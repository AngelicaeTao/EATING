package com.ntu.eating.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "checkins")
public class Checkin {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserAccount user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dish_id", nullable = false)
    private Dish dish;

    @Column(nullable = false)
    private int rating;

    @Column(precision = 8, scale = 2)
    private BigDecimal paidPrice;

    @Column
    private Integer queueMinutes;

    @Column(length = 1000)
    private String content;

    @Column(length = 255)
    private String photoUrl;

    @Column(nullable = false)
    private boolean syncedToPost;

    @ElementCollection
    @CollectionTable(name = "checkin_taste_tags", joinColumns = @JoinColumn(name = "checkin_id"))
    @Column(name = "tag_name", nullable = false, length = 24)
    private Set<String> tasteTags = new LinkedHashSet<>();

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public UserAccount getUser() { return user; }
    public void setUser(UserAccount user) { this.user = user; }
    public Dish getDish() { return dish; }
    public void setDish(Dish dish) { this.dish = dish; }
    public int getRating() { return rating; }
    public void setRating(int rating) { this.rating = rating; }
    public BigDecimal getPaidPrice() { return paidPrice; }
    public void setPaidPrice(BigDecimal paidPrice) { this.paidPrice = paidPrice; }
    public Integer getQueueMinutes() { return queueMinutes; }
    public void setQueueMinutes(Integer queueMinutes) { this.queueMinutes = queueMinutes; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public boolean isSyncedToPost() { return syncedToPost; }
    public void setSyncedToPost(boolean syncedToPost) { this.syncedToPost = syncedToPost; }
    public Set<String> getTasteTags() { return tasteTags; }
    public void setTasteTags(Set<String> tasteTags) { this.tasteTags = tasteTags; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
