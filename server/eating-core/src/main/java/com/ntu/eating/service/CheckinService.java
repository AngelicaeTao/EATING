package com.ntu.eating.service;

import com.ntu.eating.common.BusinessException;
import com.ntu.eating.common.PageResponse;
import com.ntu.eating.dto.ApiDtos.*;
import com.ntu.eating.entity.Checkin;
import com.ntu.eating.entity.Post;
import com.ntu.eating.repository.CheckinRepository;
import com.ntu.eating.repository.DishRepository;
import com.ntu.eating.repository.PostRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class CheckinService {
    private final CheckinRepository checkins;
    private final DishRepository dishes;
    private final PostRepository posts;
    private final AuthService authService;

    public CheckinService(CheckinRepository checkins, DishRepository dishes,
                          PostRepository posts, AuthService authService) {
        this.checkins = checkins;
        this.dishes = dishes;
        this.posts = posts;
        this.authService = authService;
    }

    @Transactional
    public CheckinView create(Long userId, CheckinRequest request) {
        Checkin checkin = new Checkin();
        checkin.setUser(authService.getRequired(userId));
        checkin.setDish(dishes.findById(request.dishId())
                .orElseThrow(() -> BusinessException.notFound("菜品不存在")));
        applyRequest(checkin, request);
        checkins.save(checkin);
        synchronizePost(checkin, request.syncPost());
        return CheckinView.from(checkin);
    }

    @Transactional(readOnly = true)
    public PageResponse<CheckinView> mine(Long userId, int page, int size) {
        Page<Checkin> result = checkins.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(page, size));
        return toPage(result, page, size);
    }

    /** 个人汇总：图鉴点亮与本周统计不依赖分页列表。 */
    @Transactional(readOnly = true)
    public PersonalSummary mineSummary(Long userId) {
        List<Checkin> list = checkins.findByUserIdOrderByCreatedAtDesc(userId);
        LocalDate today = LocalDate.now();
        LocalDate weekStart = today.minusDays(6);
        long weekCheckins = 0;
        long weekPaidCount = 0;
        double weekSpend = 0;
        LinkedHashSet<Long> dishIds = new LinkedHashSet<>();
        LinkedHashSet<Long> canteenIds = new LinkedHashSet<>();
        LinkedHashSet<String> dates = new LinkedHashSet<>();
        Map<LocalDate, Double> spend = new LinkedHashMap<>();
        for (int index = 6; index >= 0; index--) spend.put(today.minusDays(index), 0.0);

        for (Checkin checkin : list) {
            LocalDate date = checkin.getCreatedAt().toLocalDate();
            dates.add(date.toString());
            dishIds.add(checkin.getDish().getId());
            canteenIds.add(checkin.getDish().getCanteen().getId());
            if (!date.isBefore(weekStart)) {
                weekCheckins++;
                double paid = checkin.getPaidPrice() == null ? 0 : checkin.getPaidPrice().doubleValue();
                if (checkin.getPaidPrice() != null) {
                    weekPaidCount++;
                    weekSpend += paid;
                }
                spend.merge(date, paid, Double::sum);
            }
        }

        int streak = 0;
        LocalDate cursor = dates.contains(today.toString()) ? today : today.minusDays(1);
        while (dates.contains(cursor.toString())) {
            streak++;
            cursor = cursor.minusDays(1);
        }

        List<DailySpend> weekTrend = spend.entrySet().stream()
                .map(entry -> new DailySpend(entry.getKey().toString(), round1(entry.getValue())))
                .toList();
        return new PersonalSummary(list.size(), weekCheckins, round1(weekSpend),
                weekPaidCount == 0 ? 0 : round1(weekSpend / weekPaidCount), streak,
                new ArrayList<>(dishIds), new ArrayList<>(canteenIds), new ArrayList<>(dates), weekTrend);
    }

    @Transactional(readOnly = true)
    public PageResponse<CheckinView> all(int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Checkin> result = checkins.findAllByOrderByCreatedAtDesc(pageable);
        return toPage(result, page, size);
    }

    @Transactional(readOnly = true)
    public PageResponse<PostView> posts(int page, int size) {
        Page<Post> result = posts.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size));
        return new PageResponse<>(result.getContent().stream().map(PostView::from).toList(),
                result.getTotalElements(), page, size);
    }

    @Transactional
    public CheckinView update(Long id, CheckinRequest request) {
        Checkin checkin = getRequired(id);
        checkin.setDish(dishes.findById(request.dishId())
                .orElseThrow(() -> BusinessException.notFound("菜品不存在")));
        applyRequest(checkin, request);
        synchronizePost(checkin, request.syncPost());
        return CheckinView.from(checkins.save(checkin));
    }

    @Transactional
    public void delete(Long id) {
        Checkin checkin = getRequired(id);
        deleteEntity(checkin);
    }

    @Transactional
    public void deleteByDishId(Long dishId) {
        checkins.findByDishId(dishId).forEach(this::deleteEntity);
    }

    @Transactional
    public void deleteByCanteenId(Long canteenId) {
        checkins.findByDishCanteenId(canteenId).forEach(this::deleteEntity);
    }

    @Transactional
    public void deletePost(Long id) {
        Post post = posts.findById(id).orElseThrow(() -> BusinessException.notFound("帖子不存在"));
        post.getCheckin().setSyncedToPost(false);
        posts.delete(post);
    }

    @Transactional
    public void deleteMine(Long userId, Long id) {
        Checkin checkin = getRequired(id);
        if (!checkin.getUser().getId().equals(userId)) {
            throw BusinessException.forbidden("只能删除自己的打卡");
        }
        deleteEntity(checkin);
    }

    @Transactional
    public void deleteMyPost(Long userId, Long id) {
        Post post = posts.findById(id).orElseThrow(() -> BusinessException.notFound("帖子不存在"));
        if (!post.getCheckin().getUser().getId().equals(userId)) {
            throw BusinessException.forbidden("只能删除自己的帖子");
        }
        post.getCheckin().setSyncedToPost(false);
        posts.delete(post);
    }

    @Transactional(readOnly = true)
    public Checkin getRequired(Long id) {
        return checkins.findById(id).orElseThrow(() -> BusinessException.notFound("打卡记录不存在"));
    }

    private void applyRequest(Checkin checkin, CheckinRequest request) {
        checkin.setRating(request.rating());
        checkin.setPaidPrice(request.paidPrice());
        checkin.setQueueMinutes(request.queueMinutes());
        checkin.setContent(request.content() == null || request.content().isBlank() ? null : request.content().trim());
        checkin.setPhotoUrl(request.photoUrl() == null || request.photoUrl().isBlank() ? null : request.photoUrl().trim());
        Set<String> tags = request.tasteTags() == null ? new LinkedHashSet<>() : request.tasteTags().stream()
                .filter(tag -> tag != null && !tag.isBlank())
                .map(String::trim).distinct().limit(5)
                .collect(Collectors.toCollection(LinkedHashSet::new));
        checkin.getTasteTags().clear();
        checkin.getTasteTags().addAll(tags);
    }

    @Transactional
    public CheckinView share(Long userId, Long id) {
        Checkin checkin = getRequired(id);
        if (!checkin.getUser().getId().equals(userId)) {
            throw BusinessException.forbidden("只能上传自己的打卡");
        }
        synchronizePost(checkin, true);
        return CheckinView.from(checkins.save(checkin));
    }

    private void synchronizePost(Checkin checkin, boolean shouldSync) {
        checkin.setSyncedToPost(shouldSync);
        posts.findByCheckinId(checkin.getId()).ifPresentOrElse(post -> {
            if (!shouldSync) posts.delete(post);
        }, () -> {
            if (shouldSync) {
                Post post = new Post();
                post.setCheckin(checkin);
                posts.save(post);
            }
        });
    }

    private void deleteEntity(Checkin checkin) {
        posts.findByCheckinId(checkin.getId()).ifPresent(posts::delete);
        checkins.delete(checkin);
    }

    private PageResponse<CheckinView> toPage(Page<Checkin> result, int page, int size) {
        return new PageResponse<>(result.getContent().stream().map(CheckinView::from).toList(),
                result.getTotalElements(), page, size);
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
