package com.ntu.eating.dto;

import com.ntu.eating.entity.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

public final class ApiDtos {
    private ApiDtos() {}

    public record RegisterRequest(
            @Pattern(regexp = "^[a-zA-Z0-9_]{3,32}$", message = "用户名需为3-32位字母、数字或下划线") String username,
            @Size(min = 6, max = 64, message = "密码长度需为6-64位") String password,
            @Size(max = 32, message = "昵称最长32个字符") String nickname) {}

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

    public record UpdateProfileRequest(@NotBlank @Size(max = 32) String nickname) {}

    public record UserView(Long id, String username, String nickname, UserRole role, LocalDateTime createdAt) {
        public static UserView from(UserAccount user) {
            return new UserView(user.getId(), user.getUsername(), user.getNickname(), user.getRole(), user.getCreatedAt());
        }
    }

    public record CanteenRequest(@NotBlank @Size(max = 64) String name, @Size(max = 128) String location) {}

    public record CanteenView(Long id, String name, String location, LocalDateTime createdAt) {
        public static CanteenView from(Canteen canteen) {
            return new CanteenView(canteen.getId(), canteen.getName(), canteen.getLocation(), canteen.getCreatedAt());
        }
    }

    public record DishRequest(
            @NotNull Long canteenId,
            @NotBlank @Size(max = 64) String name,
            @DecimalMin(value = "0.0", inclusive = true) BigDecimal price,
            @Size(max = 32) String campus,
            @Size(max = 32) String floor,
            @Size(max = 128) String stall,
            @Size(max = 500) String flavor,
            @Size(max = 64) String referencePrice,
            @Size(max = 16) String recommendation,
            @Size(max = 64) String dataNature,
            @Size(max = 255) String remark) {}

    public record DishView(Long id, Long canteenId, String canteenName, String name, BigDecimal price,
                           String campus, String floor, String stall, String flavor, String referencePrice,
                           String recommendation, String dataNature, String remark, LocalDateTime createdAt) {
        public static DishView from(Dish dish) {
            return new DishView(dish.getId(), dish.getCanteen().getId(), dish.getCanteen().getName(),
                    dish.getName(), dish.getPrice(), dish.getCampus(), dish.getFloor(), dish.getStall(),
                    dish.getFlavor(), dish.getReferencePrice(), dish.getRecommendation(), dish.getDataNature(),
                    dish.getRemark(), dish.getCreatedAt());
        }
    }

    public record CheckinRequest(
            @NotNull Long dishId,
            @Min(1) @Max(5) int rating,
            @DecimalMin(value = "0.0", inclusive = true) BigDecimal paidPrice,
            @Min(0) @Max(600) Integer queueMinutes,
            @Size(max = 1000) String content,
            @Size(max = 5) Set<@Size(max = 24) String> tasteTags,
            @Size(max = 255) String photoUrl,
            boolean syncPost) {}

    public record CheckinView(
            Long id, Long userId, String nickname, Long dishId, String dishName,
            Long canteenId, String canteenName, int rating, BigDecimal paidPrice, Integer queueMinutes,
            String content, String photoUrl,
            Set<String> tasteTags, boolean syncedToPost, LocalDateTime createdAt) {
        public static CheckinView from(Checkin checkin) {
            return new CheckinView(checkin.getId(), checkin.getUser().getId(), checkin.getUser().getNickname(),
                    checkin.getDish().getId(), checkin.getDish().getName(), checkin.getDish().getCanteen().getId(),
                    checkin.getDish().getCanteen().getName(), checkin.getRating(), checkin.getPaidPrice(),
                    checkin.getQueueMinutes(), checkin.getContent(),
                    checkin.getPhotoUrl(), new LinkedHashSet<>(checkin.getTasteTags()),
                    checkin.isSyncedToPost(), checkin.getCreatedAt());
        }
    }

    public record PostView(Long id, CheckinView checkin, LocalDateTime createdAt) {
        public static PostView from(Post post) {
            return new PostView(post.getId(), CheckinView.from(post.getCheckin()), post.getCreatedAt());
        }
    }

    public record Summary(long totalCheckins, long totalUsers, long totalDishes, long totalCanteens,
                          long todayCheckins, double averageRating, double averagePaidPrice) {}
    public record TrendPoint(String date, long count) {}
    public record TastePoint(String tag, long count) {}
    public record CanteenPoint(Long canteenId, String canteenName, long checkins,
                               double averageRating, double averagePrice) {}
    public record HeatPoint(int weekday, int hour, long count) {}

    public record DailySpend(String date, double amount) {}

    /** 个人打卡汇总：图鉴点亮、连续天数、本周统计，不受列表分页上限影响。 */
    public record PersonalSummary(long totalCheckins, long weekCheckins, double weekSpend,
                                  double averagePaidPrice, int streak,
                                  java.util.List<Long> litDishIds,
                                  java.util.List<Long> visitedCanteenIds,
                                  java.util.List<String> checkinDates,
                                  java.util.List<DailySpend> weekTrend) {}

    public record SchoolKpi(long todayCheckins, double todayDelta, long activeUsers,
                            double avgPrice, long canteenCount) {}
    public record SchoolTrendPoint(String label, long value) {}
    public record SchoolTastePoint(String label, double value, long pct) {}
    public record SchoolCanteenPoint(String name, long checkins, double rating, double price) {}
    public record HeatMatrix(java.util.List<String> days, java.util.List<String> slots,
                             java.util.List<java.util.List<Long>> values) {}
    public record SchoolStats(String source, String updatedAt, SchoolKpi kpi,
                              java.util.List<SchoolTrendPoint> trend,
                              java.util.List<SchoolTastePoint> taste,
                              java.util.List<SchoolCanteenPoint> canteens,
                              HeatMatrix heat) {}
}
