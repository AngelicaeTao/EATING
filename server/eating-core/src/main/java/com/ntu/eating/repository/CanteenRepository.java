package com.ntu.eating.repository;

import com.ntu.eating.entity.Canteen;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CanteenRepository extends JpaRepository<Canteen, Long> {
    Optional<Canteen> findByName(String name);
    boolean existsByName(String name);
}
