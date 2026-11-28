package com.ntu.eating.service;

import com.ntu.eating.entity.*;
import com.ntu.eating.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.List;

/**
 * 一次性演示数据补齐器：幂等，通过启动参数 --enhance.demo=true 触发。
 * 1) 创建 demo / Demo123456 演示账号并灌打卡；
 * 2) 给「测试食堂」补打卡（该食堂当前 0 打卡）；
 * 3) 整体追加一批打卡，让图鉴/广场更热闹；
 * 4) 把高分未同步打卡同步到广场帖子。
 * 所有步骤按阈值幂等：达到目标数量后不再重复灌入，多次启动安全。
 */
@Service
public class DemoDataEnhancer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoDataEnhancer.class);
    private static final int DEMO_CHECKIN_TARGET = 6;
    private static final int TEST_CANTEEN_TARGET = 6;
    private static final int TOTAL_CHECKIN_FLOOR = 130;
    private static final int POST_TARGET = 40;

    private final CanteenRepository canteens;
    private final DishRepository dishes;
    private final UserAccountRepository users;
    private final CheckinRepository checkins;
    private final PostRepository posts;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final Path uploadRoot;
    private final boolean enabled;

    public DemoDataEnhancer(CanteenRepository canteens, DishRepository dishes, UserAccountRepository users,
                            CheckinRepository checkins, PostRepository posts,
                            @Value("${eating.upload-dir}") String uploadDir,
                            @Value("${enhance.demo:false}") boolean enabled) {
        this.canteens = canteens;
        this.dishes = dishes;
        this.users = users;
        this.checkins = checkins;
        this.posts = posts;
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.enabled = enabled;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        if (!enabled) return;
        Random random = new Random(20261129L);
        LocalDate today = LocalDate.now();

        // 1. 演示账号 demo / Demo123456
        UserAccount demo = users.findByUsername("demo").orElseGet(() -> {
            UserAccount u = new UserAccount();
            u.setUsername("demo");
            u.setPasswordHash(passwordEncoder.encode("Demo123456"));
            u.setNickname("演示用户");
            return users.save(u);
        });
        List<UserAccount> actors = new ArrayList<>();
        actors.add(demo);
        users.findByUsername("demo02").ifPresent(actors::add);
        users.findByUsername("demo03").ifPresent(actors::add);

        List<Dish> allDishes = dishes.findAll();
        Canteen testCanteen = canteens.findByName("测试食堂").orElse(null);
        List<Dish> testDishes = testCanteen != null ? dishes.findByCanteenId(testCanteen.getId()) : List.of();

        List<Checkin> created = new ArrayList<>();

        // 2. demo 账号灌 DEMO_CHECKIN_TARGET 条打卡（覆盖各食堂，含测试食堂）
        int demoCount = checkins.findByUserIdOrderByCreatedAtDesc(demo.getId()).size();
        if (demoCount < DEMO_CHECKIN_TARGET) {
            for (Dish dish : pickDishes(allDishes, testDishes, DEMO_CHECKIN_TARGET - demoCount, random)) {
                created.add(buildCheckin(demo, dish, random, today.minusDays(created.size()), created.size() % 3));
            }
        }

        // 3. 测试食堂补打卡到 TEST_CANTEEN_TARGET 条
        if (testCanteen != null) {
            int testCount = checkins.findByDishCanteenId(testCanteen.getId()).size();
            if (testCount < TEST_CANTEEN_TARGET && !testDishes.isEmpty()) {
                int need = TEST_CANTEEN_TARGET - testCount;
                for (int i = 0; i < need; i++) {
                    Dish dish = testDishes.get(random.nextInt(testDishes.size()));
                    UserAccount u = actors.get(random.nextInt(actors.size()));
                    created.add(buildCheckin(u, dish, random, today.minusDays(random.nextInt(7)), random.nextInt(3)));
                }
            }
        }

        // 4. 整体追加打卡到 TOTAL_CHECKIN_FLOOR
        long projected = checkins.count() + created.size();
        if (projected < TOTAL_CHECKIN_FLOOR) {
            int extra = (int) Math.min(TOTAL_CHECKIN_FLOOR - projected, 25);
            for (int i = 0; i < extra; i++) {
                Dish dish = allDishes.get(random.nextInt(allDishes.size()));
                UserAccount u = actors.get(random.nextInt(actors.size()));
                created.add(buildCheckin(u, dish, random, today.minusDays(random.nextInt(14)), random.nextInt(3)));
            }
        }

        if (!created.isEmpty()) {
            checkins.saveAll(created);
            log.info("DemoDataEnhancer 新增打卡 {} 条", created.size());
        }

        // 5. 同步高分打卡到广场帖子，补到 POST_TARGET 条
        syncPosts(created, random);
        log.info("DemoDataEnhancer 完成：demo={}, 测试食堂={}, 总打卡≈{}, 帖子≈{}",
                checkins.findByUserIdOrderByCreatedAtDesc(demo.getId()).size(),
                testCanteen != null ? checkins.findByDishCanteenId(testCanteen.getId()).size() : -1,
                checkins.count(), posts.count());
    }

    private void syncPosts(List<Checkin> newlyCreated, Random random) {
        long current = posts.count();
        if (current >= POST_TARGET) return;
        int need = (int) (POST_TARGET - current);

        Map<Long, Checkin> candidateMap = new LinkedHashMap<>();
        for (Checkin c : newlyCreated) if (c.getId() != null && c.getRating() >= 4 && !c.isSyncedToPost()) candidateMap.put(c.getId(), c);
        for (Checkin c : checkins.findAll()) if (c.getRating() >= 4 && !c.isSyncedToPost()) candidateMap.put(c.getId(), c);

        List<Checkin> candidates = new ArrayList<>(candidateMap.values());
        candidates.sort(Comparator.comparingInt(Checkin::getRating).reversed()
                .thenComparing(Checkin::getCreatedAt, Comparator.reverseOrder()));

        List<Post> newPosts = new ArrayList<>();
        List<Checkin> toUpdate = new ArrayList<>();
        for (Checkin c : candidates) {
            if (newPosts.size() >= need) break;
            c.setSyncedToPost(true);
            if (c.getPhotoUrl() == null) {
                try { c.setPhotoUrl(createTestImage(c.getDish())); } catch (IOException ignored) { log.warn("生成测试图失败 dish={}", c.getDish().getId()); }
            }
            c.setContent("演示数据｜" + c.getContent());
            toUpdate.add(c);
            Post p = new Post();
            p.setCheckin(c);
            p.setCreatedAt(c.getCreatedAt());
            newPosts.add(p);
        }
        if (!toUpdate.isEmpty()) checkins.saveAll(toUpdate);
        if (!newPosts.isEmpty()) posts.saveAll(newPosts);
        log.info("DemoDataEnhancer 同步广场帖子 {} 条", newPosts.size());
    }

    private Checkin buildCheckin(UserAccount u, Dish dish, Random random, LocalDate date, int meal) {
        Checkin ci = new Checkin();
        ci.setUser(u);
        ci.setDish(dish);
        ci.setRating(3 + random.nextInt(3));
        ci.setPaidPrice(BigDecimal.valueOf(8 + random.nextInt(20)));
        ci.setQueueMinutes(3 + random.nextInt(15));
        ci.setCreatedAt(mealTime(date, meal, random));
        ci.setTasteTags(tasteTags(dish));
        ci.setContent("尝试了「" + dish.getName() + "」，" + (random.nextBoolean() ? "味道不错，会再来。" : "中规中矩，性价比还行。"));
        ci.setSyncedToPost(false);
        return ci;
    }

    private List<Dish> pickDishes(List<Dish> all, List<Dish> testDishes, int n, Random random) {
        List<Dish> result = new ArrayList<>();
        Set<Long> seen = new HashSet<>();
        if (!testDishes.isEmpty()) {
            Dish d = testDishes.get(random.nextInt(testDishes.size()));
            result.add(d); seen.add(d.getId());
        }
        int guard = 0;
        while (result.size() < n && guard++ < 200) {
            Dish d = all.get(random.nextInt(all.size()));
            if (seen.add(d.getId())) result.add(d);
        }
        return result;
    }

    private LocalDateTime mealTime(LocalDate date, int meal, Random random) {
        int hour = switch (meal) {
            case 0 -> 6 + random.nextInt(3);
            case 1 -> 10 + random.nextInt(3);
            default -> 16 + random.nextInt(4);
        };
        return date.atTime(hour, random.nextInt(60));
    }

    private LinkedHashSet<String> tasteTags(Dish dish) {
        String text = Objects.requireNonNullElse(dish.getFlavor(), "") + Objects.requireNonNullElse(dish.getRemark(), "");
        LinkedHashSet<String> tags = new LinkedHashSet<>();
        if (containsAny(text, "麻辣", "香辣", "重口", "辣")) tags.add("麻辣");
        if (containsAny(text, "清淡", "汤清", "爽口")) tags.add("清淡");
        if (containsAny(text, "鲜", "汤鲜")) tags.add("鲜香");
        if (containsAny(text, "脆", "酥", "炸")) tags.add("酥脆");
        if (containsAny(text, "咖喱", "孜然", "卤")) tags.add("浓香");
        if (tags.isEmpty()) tags.add("家常");
        return tags;
    }

    private boolean containsAny(String text, String... words) {
        return Arrays.stream(words).anyMatch(text::contains);
    }

    private String createTestImage(Dish dish) throws IOException {
        Path directory = uploadRoot.resolve("seed");
        Files.createDirectories(directory);
        String filename = "dish-" + dish.getId() + ".png";
        Path target = directory.resolve(filename);
        if (!Files.exists(target)) {
            int width = 1200, height = 800;
            BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
            Graphics2D graphics = image.createGraphics();
            graphics.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            Color[] palettes = {new Color(232, 244, 238), new Color(252, 239, 222), new Color(232, 239, 250)};
            Color background = palettes[(int) (dish.getId() % palettes.length)];
            graphics.setPaint(new GradientPaint(0, 0, background, width, height, Color.WHITE));
            graphics.fillRect(0, 0, width, height);
            graphics.setColor(new Color(32, 48, 43));
            graphics.setFont(new Font("Microsoft YaHei", Font.BOLD, 34));
            graphics.drawString("通大干饭图鉴 · 演示数据", 64, 82);
            graphics.setFont(new Font("Microsoft YaHei", Font.BOLD, dish.getName().length() > 12 ? 56 : 76));
            drawCentered(graphics, dish.getName(), width / 2, 355);
            graphics.setFont(new Font("Microsoft YaHei", Font.PLAIN, 32));
            graphics.setColor(new Color(75, 91, 85));
            drawCentered(graphics, dish.getCanteen().getName() + " · " + dish.getStall(), width / 2, 430);
            graphics.setColor(new Color(185, 62, 48));
            graphics.setFont(new Font("Microsoft YaHei", Font.BOLD, 54));
            graphics.drawString("演示", width - 200, height - 80);
            graphics.dispose();
            ImageIO.write(image, "png", target.toFile());
        }
        return "/uploads/seed/" + filename;
    }

    private void drawCentered(Graphics2D graphics, String text, int centerX, int y) {
        FontMetrics metrics = graphics.getFontMetrics();
        graphics.drawString(text, centerX - metrics.stringWidth(text) / 2, y);
    }
}
