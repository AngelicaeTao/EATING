package com.ntu.eating.repository;

import com.ntu.eating.entity.Checkin;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface CheckinRepository extends JpaRepository<Checkin, Long> {
    Page<Checkin> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);
    List<Checkin> findByUserIdOrderByCreatedAtDesc(Long userId);
    Page<Checkin> findAllByOrderByCreatedAtDesc(Pageable pageable);
    List<Checkin> findByDishId(Long dishId);
    List<Checkin> findByDishCanteenId(Long canteenId);
    long countByCreatedAtGreaterThanEqual(LocalDateTime time);

    @Query("select coalesce(avg(c.rating), 0) from Checkin c")
    Double averageRating();

    @Query("select coalesce(avg(c.paidPrice), 0) from Checkin c where c.paidPrice is not null")
    Double averagePaidPrice();

    @Query("select coalesce(avg(c.paidPrice), 0) from Checkin c where c.paidPrice is not null and c.createdAt >= :start")
    Double averagePaidPriceSince(@Param("start") LocalDateTime start);

    @Query("select count(distinct c.user.id) from Checkin c where c.createdAt >= :start")
    long activeUsersSince(@Param("start") LocalDateTime start);

    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    @Query("""
            select function('date_format', c.createdAt, '%Y-%m-%d'), count(c)
            from Checkin c
            where c.createdAt >= :start
            group by function('date_format', c.createdAt, '%Y-%m-%d')
            order by function('date_format', c.createdAt, '%Y-%m-%d')
            """)
    List<Object[]> checkinTrend(@Param("start") LocalDateTime start);

    @Query("""
            select tag, count(c.id)
            from Checkin c join c.tasteTags tag
            group by tag
            order by count(c.id) desc
            """)
    List<Object[]> tastePreferences();

    @Query("""
            select d.canteen.id, d.canteen.name, count(c), coalesce(avg(c.rating), 0),
                   coalesce(avg(c.paidPrice), 0)
            from Checkin c join c.dish d
            group by d.canteen.id, d.canteen.name
            order by count(c) desc
            """)
    List<Object[]> canteenPopularity();

    @Query(value = """
            select dayofweek(created_at) as weekday, hour(created_at) as hour_value, count(*) as amount
            from checkins
            group by dayofweek(created_at), hour(created_at)
            order by weekday, hour_value
            """, nativeQuery = true)
    List<Object[]> mealtimeHeat();
}
