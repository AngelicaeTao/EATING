package com.ntu.eating.repository;

import com.ntu.eating.entity.Dish;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface DishRepository extends JpaRepository<Dish, Long> {
    Optional<Dish> findByCanteenIdAndStallAndName(Long canteenId, String stall, String name);
    List<Dish> findByCanteenId(Long canteenId);

    @Query("""
            select d from Dish d
            where (:canteenId is null or d.canteen.id = :canteenId)
              and (:keyword is null or d.name like concat('%', :keyword, '%'))
            order by d.createdAt desc
            """)
    Page<Dish> search(@Param("canteenId") Long canteenId, @Param("keyword") String keyword, Pageable pageable);
}
