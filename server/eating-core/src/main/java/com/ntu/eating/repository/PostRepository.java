package com.ntu.eating.repository;

import com.ntu.eating.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PostRepository extends JpaRepository<Post, Long> {
    Optional<Post> findByCheckinId(Long checkinId);
    Page<Post> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
