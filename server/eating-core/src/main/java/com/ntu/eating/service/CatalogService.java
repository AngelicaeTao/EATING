package com.ntu.eating.service;

import com.ntu.eating.common.BusinessException;
import com.ntu.eating.common.PageResponse;
import com.ntu.eating.dto.ApiDtos.*;
import com.ntu.eating.entity.Canteen;
import com.ntu.eating.entity.Dish;
import com.ntu.eating.repository.CanteenRepository;
import com.ntu.eating.repository.DishRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class CatalogService {
    private final CanteenRepository canteens;
    private final DishRepository dishes;
    private final AuthService authService;
    private final CheckinService checkinService;

    public CatalogService(CanteenRepository canteens, DishRepository dishes,
                          AuthService authService, CheckinService checkinService) {
        this.canteens = canteens;
        this.dishes = dishes;
        this.authService = authService;
        this.checkinService = checkinService;
    }

    @Transactional(readOnly = true)
    public List<CanteenView> listCanteens() {
        return canteens.findAll(Sort.by("name")).stream().map(CanteenView::from).toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<DishView> searchDishes(Long canteenId, String keyword, int page, int size) {
        String normalizedKeyword = keyword == null || keyword.isBlank() ? null : keyword.trim();
        Page<Dish> result = dishes.search(canteenId, normalizedKeyword, PageRequest.of(page, size));
        return new PageResponse<>(result.getContent().stream().map(DishView::from).toList(),
                result.getTotalElements(), page, size);
    }

    @Transactional
    public DishView createDish(Long userId, DishRequest request) {
        Canteen canteen = getCanteen(request.canteenId());
        String name = request.name().trim();
        String stall = trimToEmpty(request.stall());
        dishes.findByCanteenIdAndStallAndName(canteen.getId(), stall, name).ifPresent(d -> {
            throw BusinessException.conflict("该食堂窗口下已存在同名菜品");
        });
        Dish dish = new Dish();
        dish.setCanteen(canteen);
        dish.setName(name);
        dish.setPrice(request.price());
        applyDetails(dish, request);
        if (userId != null) dish.setCreatedBy(authService.getRequired(userId));
        return DishView.from(dishes.save(dish));
    }

    @Transactional
    public CanteenView createCanteen(CanteenRequest request) {
        String name = request.name().trim();
        if (canteens.existsByName(name)) throw BusinessException.conflict("食堂已存在");
        Canteen canteen = new Canteen();
        canteen.setName(name);
        canteen.setLocation(trimToNull(request.location()));
        return CanteenView.from(canteens.save(canteen));
    }

    @Transactional
    public CanteenView updateCanteen(Long id, CanteenRequest request) {
        Canteen canteen = getCanteen(id);
        String name = request.name().trim();
        canteens.findByName(name).filter(other -> !other.getId().equals(id)).ifPresent(other -> {
            throw BusinessException.conflict("食堂名称已被使用");
        });
        canteen.setName(name);
        canteen.setLocation(trimToNull(request.location()));
        return CanteenView.from(canteens.save(canteen));
    }

    @Transactional
    public DishView updateDish(Long id, DishRequest request) {
        Dish dish = getDish(id);
        Canteen canteen = getCanteen(request.canteenId());
        String name = request.name().trim();
        String stall = trimToEmpty(request.stall());
        dishes.findByCanteenIdAndStallAndName(canteen.getId(), stall, name).filter(other -> !other.getId().equals(id)).ifPresent(other -> {
            throw BusinessException.conflict("该食堂窗口下已存在同名菜品");
        });
        dish.setCanteen(canteen);
        dish.setName(name);
        dish.setPrice(request.price());
        applyDetails(dish, request);
        return DishView.from(dishes.save(dish));
    }

    @Transactional
    public void deleteDish(Long id) {
        Dish dish = getDish(id);
        checkinService.deleteByDishId(dish.getId());
        dishes.delete(dish);
    }

    @Transactional
    public void deleteCanteen(Long id) {
        Canteen canteen = getCanteen(id);
        checkinService.deleteByCanteenId(canteen.getId());
        dishes.findByCanteenId(canteen.getId()).forEach(dishes::delete);
        canteens.delete(canteen);
    }

    @Transactional(readOnly = true)
    public Canteen getCanteen(Long id) {
        return canteens.findById(id).orElseThrow(() -> BusinessException.notFound("食堂不存在"));
    }

    @Transactional(readOnly = true)
    public Dish getDish(Long id) {
        return dishes.findById(id).orElseThrow(() -> BusinessException.notFound("菜品不存在"));
    }

    private void applyDetails(Dish dish, DishRequest request) {
        dish.setCampus(trimToEmpty(request.campus()));
        dish.setFloor(trimToEmpty(request.floor()));
        dish.setStall(trimToEmpty(request.stall()));
        dish.setFlavor(trimToNull(request.flavor()));
        dish.setReferencePrice(trimToNull(request.referencePrice()));
        dish.setRecommendation(trimToNull(request.recommendation()));
        dish.setDataNature(request.dataNature() == null || request.dataNature().isBlank()
                ? "用户补录" : request.dataNature().trim());
        dish.setRemark(trimToNull(request.remark()));
    }

    private String trimToEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
