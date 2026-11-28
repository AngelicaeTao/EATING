package com.ntu.eating.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "dishes", uniqueConstraints = @UniqueConstraint(columnNames = {"canteen_id", "stall", "name"}))
public class Dish {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "canteen_id", nullable = false)
    private Canteen canteen;

    @Column(nullable = false, length = 64)
    private String name;

    @Column(precision = 8, scale = 2)
    private BigDecimal price;

    @Column(nullable = false, length = 32)
    private String campus = "";

    @Column(nullable = false, length = 32)
    private String floor = "";

    @Column(nullable = false, length = 128)
    private String stall = "";

    @Column(length = 500)
    private String flavor;

    @Column(length = 64)
    private String referencePrice;

    @Column(length = 16)
    private String recommendation;

    @Column(nullable = false, length = 64)
    private String dataNature = "用户补录";

    @Column(length = 255)
    private String remark;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private UserAccount createdBy;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Canteen getCanteen() { return canteen; }
    public void setCanteen(Canteen canteen) { this.canteen = canteen; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public String getCampus() { return campus; }
    public void setCampus(String campus) { this.campus = campus; }
    public String getFloor() { return floor; }
    public void setFloor(String floor) { this.floor = floor; }
    public String getStall() { return stall; }
    public void setStall(String stall) { this.stall = stall; }
    public String getFlavor() { return flavor; }
    public void setFlavor(String flavor) { this.flavor = flavor; }
    public String getReferencePrice() { return referencePrice; }
    public void setReferencePrice(String referencePrice) { this.referencePrice = referencePrice; }
    public String getRecommendation() { return recommendation; }
    public void setRecommendation(String recommendation) { this.recommendation = recommendation; }
    public String getDataNature() { return dataNature; }
    public void setDataNature(String dataNature) { this.dataNature = dataNature; }
    public String getRemark() { return remark; }
    public void setRemark(String remark) { this.remark = remark; }
    public UserAccount getCreatedBy() { return createdBy; }
    public void setCreatedBy(UserAccount createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
