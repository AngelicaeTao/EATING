package com.ntu.eating.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ntu.eating.entity.*;
import com.ntu.eating.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.List;

@Service
public class SeedDataInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(SeedDataInitializer.class);
    private final CanteenRepository canteens;
    private final DishRepository dishes;
    private final UserAccountRepository users;
    private final CheckinRepository checkins;
    private final PostRepository posts;
    private final ObjectMapper objectMapper;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final Path uploadRoot;
    private final boolean enabled;

    public SeedDataInitializer(CanteenRepository canteens, DishRepository dishes, UserAccountRepository users,
                               CheckinRepository checkins, PostRepository posts, ObjectMapper objectMapper,
                               @Value("${eating.upload-dir}") String uploadDir,
                               @Value("${eating.seed.enabled:true}") boolean enabled) {
        this.canteens = canteens;
        this.dishes = dishes;
        this.users = users;
        this.checkins = checkins;
        this.posts = posts;
        this.objectMapper = objectMapper;
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.enabled = enabled;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        if (!enabled) return;
        List<Dish> seededDishes = seedCatalog();
        List<UserAccount> demoUsers = seedUsers();
        if (checkins.count() > 0) {
            log.info("检测到已有打卡数据，跳过演示打卡与广场初始化");
            return;
        }
        seedCheckins(seededDishes, demoUsers);
        log.info("默认数据初始化完成：{}条菜品、3个演示用户、90条打卡、27条广场帖子", seededDishes.size());
    }

    private List<Dish> seedCatalog() throws IOException {
        List<SeedDish> seedDishes = objectMapper.readValue(new ClassPathResource("seed/dishes.json").getInputStream(),
                new TypeReference<>() {});
        List<Dish> result = new ArrayList<>();
        for (SeedDish seed : seedDishes) {
            Canteen canteen = canteens.findByName(seed.canteen()).orElseGet(() -> {
                Canteen created = new Canteen();
                created.setName(seed.canteen());
                created.setLocation(seed.campus());
                return canteens.save(created);
            });
            Dish dish = dishes.findByCanteenIdAndStallAndName(canteen.getId(), seed.stall(), seed.name())
                    .orElseGet(Dish::new);
            if (dish.getId() != null) {
                result.add(dish);
                continue;
            }
            dish.setCanteen(canteen);
            dish.setCampus(seed.campus());
            dish.setFloor(seed.floor());
            dish.setStall(seed.stall());
            dish.setName(seed.name());
            dish.setFlavor(seed.flavor());
            dish.setReferencePrice(seed.referencePrice());
            dish.setRecommendation(seed.recommendation());
            dish.setDataNature(seed.dataNature());
            dish.setRemark(seed.remark());
            result.add(dishes.save(dish));
        }
        return result;
    }

    private List<UserAccount> seedUsers() {
        String[] nicknames = {"食堂探险家", "干饭小队长", "面条爱好者"};
        List<UserAccount> result = new ArrayList<>();
        for (int index = 0; index < 3; index++) {
            String username = "demo0" + (index + 1);
            int userIndex = index;
            UserAccount user = users.findByUsername(username).orElseGet(() -> {
                UserAccount created = new UserAccount();
                created.setUsername(username);
                created.setPasswordHash(passwordEncoder.encode("Demo123456"));
                created.setNickname(nicknames[userIndex]);
                return users.save(created);
            });
            result.add(user);
        }
        return result;
    }

    private void seedCheckins(List<Dish> dishList, List<UserAccount> demoUsers) throws IOException {
        Random random = new Random(20261128L);
        List<Checkin> created = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (int day = 0; day < 30; day++) {
            for (int userIndex = 0; userIndex < 3; userIndex++) {
                Checkin checkin = new Checkin();
                checkin.setUser(demoUsers.get(userIndex));
                checkin.setDish(dishList.get(random.nextInt(dishList.size())));
                checkin.setRating(switch (random.nextInt(5)) {
                    case 0 -> 3;
                    case 1, 2 -> 4;
                    default -> 5;
                });
                checkin.setCreatedAt(mealTime(today.minusDays(29L - day), (day + userIndex) % 3, random));
                checkin.setTasteTags(tasteTags(checkin.getDish()));
                checkin.setContent("演示数据｜尝试了「" + checkin.getDish().getName() + "」。"
                        + Objects.requireNonNullElse(checkin.getDish().getFlavor(), "整体体验不错。"));
                created.add(checkin);
            }
        }
        checkins.saveAll(created);
        List<Checkin> synced = created.stream()
                .sorted(Comparator.comparingInt(Checkin::getRating).reversed()
                        .thenComparing(Checkin::getCreatedAt, Comparator.reverseOrder()))
                .limit(27).toList();
        for (Checkin checkin : synced) {
            checkin.setContent("测试数据，图片为测试用图。\n" + checkin.getContent());
            checkin.setPhotoUrl(createTestImage(checkin.getDish()));
            checkin.setSyncedToPost(true);
            Post post = new Post();
            post.setCheckin(checkin);
            post.setCreatedAt(checkin.getCreatedAt());
            posts.save(post);
        }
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
            int width = 1200;
            int height = 800;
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
            graphics.drawString("测试用图", width - 300, height - 80);
            graphics.setFont(new Font("SansSerif", Font.PLAIN, 26));
            graphics.drawString("TEST IMAGE / NOT A REAL USER PHOTO", 64, height - 80);
            graphics.dispose();
            ImageIO.write(image, "png", target.toFile());
        }
        return "/uploads/seed/" + filename;
    }

    private void drawCentered(Graphics2D graphics, String text, int centerX, int y) {
        FontMetrics metrics = graphics.getFontMetrics();
        graphics.drawString(text, centerX - metrics.stringWidth(text) / 2, y);
    }

    public record SeedDish(int sourceRow, String campus, String canteen, String floor, String stall,
                           String name, String flavor, String referencePrice, String recommendation,
                           String dataNature, String remark) {}
}
