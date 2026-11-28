package com.ntu.eating.service;

import com.ntu.eating.dto.ApiDtos.*;
import com.ntu.eating.repository.CanteenRepository;
import com.ntu.eating.repository.CheckinRepository;
import com.ntu.eating.repository.DishRepository;
import com.ntu.eating.repository.UserAccountRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class StatsService {
    private final CheckinRepository checkins;
    private final UserAccountRepository users;
    private final DishRepository dishes;
    private final CanteenRepository canteens;

    public StatsService(CheckinRepository checkins, UserAccountRepository users,
                        DishRepository dishes, CanteenRepository canteens) {
        this.checkins = checkins;
        this.users = users;
        this.dishes = dishes;
        this.canteens = canteens;
    }

    public Summary summary() {
        return new Summary(checkins.count(), users.count(), dishes.count(), canteens.count(),
                checkins.countByCreatedAtGreaterThanEqual(LocalDate.now().atStartOfDay()),
                checkins.averageRating(), checkins.averagePaidPrice());
    }

    public List<TrendPoint> trend(int days) {
        LocalDate startDate = LocalDate.now().minusDays(days - 1L);
        Map<LocalDate, TrendPoint> points = checkins.checkinTrend(startDate.atStartOfDay()).stream()
                .map(row -> new TrendPoint((String) row[0], ((Number) row[1]).longValue()))
                .collect(Collectors.toMap(row -> LocalDate.parse(row.date()), Function.identity()));
        return startDate.datesUntil(LocalDate.now().plusDays(1))
                .map(date -> points.getOrDefault(date, new TrendPoint(date.toString(), 0)))
                .toList();
    }

    public List<TastePoint> tastePreferences() {
        return checkins.tastePreferences().stream()
                .map(row -> new TastePoint((String) row[0], ((Number) row[1]).longValue()))
                .toList();
    }

    public List<CanteenPoint> canteenPopularity() {
        return checkins.canteenPopularity().stream()
                .map(row -> new CanteenPoint(((Number) row[0]).longValue(), (String) row[1],
                        ((Number) row[2]).longValue(), ((Number) row[3]).doubleValue(),
                        ((Number) row[4]).doubleValue()))
                .toList();
    }

    public List<HeatPoint> mealtimeHeat() {
        return checkins.mealtimeHeat().stream()
                .map(row -> new HeatPoint(((Number) row[0]).intValue(), ((Number) row[1]).intValue(),
                        ((Number) row[2]).longValue()))
                .toList();
    }

    /** 电脑端数据总览使用的一次性聚合，字段与前端 SchoolStats 对齐。 */
    public SchoolStats schoolStats() {
        LocalDate today = LocalDate.now();
        LocalDateTime todayStart = today.atStartOfDay();
        LocalDateTime yesterdayStart = today.minusDays(1).atStartOfDay();
        LocalDateTime weekStart = today.minusDays(6).atStartOfDay();

        long todayCheckins = checkins.countByCreatedAtGreaterThanEqual(todayStart);
        long yesterdayCheckins = checkins.countByCreatedAtBetween(yesterdayStart, todayStart);
        double todayDelta = yesterdayCheckins == 0
                ? (todayCheckins > 0 ? 100 : 0)
                : round1((todayCheckins - yesterdayCheckins) * 100.0 / yesterdayCheckins);

        Double weekAverage = checkins.averagePaidPriceSince(weekStart);
        SchoolKpi kpi = new SchoolKpi(todayCheckins, todayDelta,
                checkins.activeUsersSince(weekStart), round1(weekAverage == null ? 0 : weekAverage),
                canteens.count());

        List<SchoolTrendPoint> trend = trend(7).stream()
                .map(point -> new SchoolTrendPoint(shortDate(point.date()), point.count()))
                .toList();

        Map<String, Long> tasteCounts = new LinkedHashMap<>();
        for (String label : List.of("辣", "甜", "咸", "油", "清淡")) tasteCounts.put(label, 0L);
        for (TastePoint point : tastePreferences()) {
            if (tasteCounts.containsKey(point.tag())) tasteCounts.put(point.tag(), point.count());
        }
        long tasteTotal = tasteCounts.values().stream().mapToLong(Long::longValue).sum();
        long tasteMax = Math.max(1, tasteCounts.values().stream().mapToLong(Long::longValue).max().orElse(0));
        List<SchoolTastePoint> taste = tasteCounts.entrySet().stream()
                .map(entry -> new SchoolTastePoint(entry.getKey(),
                        round1(entry.getValue() * 1.0 / tasteMax),
                        tasteTotal == 0 ? 0 : Math.round(entry.getValue() * 100.0 / tasteTotal)))
                .toList();

        List<SchoolCanteenPoint> canteenRows = canteenPopularity().stream()
                .map(point -> new SchoolCanteenPoint(point.canteenName(), point.checkins(),
                        round1(point.averageRating()), round1(point.averagePrice())))
                .toList();

        return new SchoolStats("server", LocalDateTime.now().format(DateTimeFormatter.ofPattern("今日 HH:mm")),
                kpi, trend, taste, canteenRows, heatMatrix());
    }

    private HeatMatrix heatMatrix() {
        String[] days = {"周一", "周二", "周三", "周四", "周五", "周六", "周日"};
        String[] slots = {"早餐", "午餐", "晚餐", "夜宵"};
        long[][] matrix = new long[7][4];
        for (HeatPoint point : mealtimeHeat()) {
            int day = Math.floorMod(point.weekday() + 5, 7);
            int slot;
            if (point.hour() < 5) slot = 3;
            else if (point.hour() < 10) slot = 0;
            else if (point.hour() < 15) slot = 1;
            else if (point.hour() < 20) slot = 2;
            else slot = 3;
            matrix[day][slot] += point.count();
        }
        List<List<Long>> values = new ArrayList<>();
        for (long[] row : matrix) {
            List<Long> line = new ArrayList<>();
            for (long value : row) line.add(value);
            values.add(line);
        }
        return new HeatMatrix(List.of(days), List.of(slots), values);
    }

    private String shortDate(String date) {
        try {
            LocalDate parsed = LocalDate.parse(date);
            return parsed.getMonthValue() + "/" + parsed.getDayOfMonth();
        } catch (RuntimeException exception) {
            return date;
        }
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
