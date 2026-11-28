package com.ntu.eating.service;

import com.ntu.eating.common.BusinessException;
import com.ntu.eating.entity.Canteen;
import com.ntu.eating.entity.Dish;
import com.ntu.eating.repository.CanteenRepository;
import com.ntu.eating.repository.DishRepository;
import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 食堂菜品清单导入。
 * 支持表头别名、一行多菜拆分、参考价解析、重复行标记与按行勾选导入。
 */
@Service
public class ExcelImportService {
    private static final Pattern PRICE_NUMBER = Pattern.compile("(\\d+(?:\\.\\d+)?)");
    private static final String[] DISH_SEPARATORS = {"、", "，", ",", "；", ";", "/", "／", "\n", "\r"};

    private static final Map<String, String> HEADER_ALIASES = new LinkedHashMap<>();

    static {
        alias("canteen", "食堂", "食堂/区域", "食堂名称", "食堂区域", "区域");
        alias("dish", "菜品明细", "菜品", "菜名", "菜品名称");
        alias("campus", "校区");
        alias("floor", "楼层");
        alias("stall", "店铺/窗口", "店铺窗口", "店铺", "窗口", "档口", "店铺/档口");
        alias("flavor", "口味与特点", "口味特点", "口味", "特点");
        alias("referencePrice", "参考价", "参考价格", "价格");
        alias("recommendation", "推荐指数", "推荐");
        alias("dataNature", "数据性质");
        alias("remark", "备注");
        alias("serial", "序号");
    }

    private static void alias(String field, String... names) {
        for (String name : names) HEADER_ALIASES.put(normalizeHeader(name), field);
    }

    private final CanteenRepository canteens;
    private final DishRepository dishes;

    public ExcelImportService(CanteenRepository canteens, DishRepository dishes) {
        this.canteens = canteens;
        this.dishes = dishes;
    }

    @Transactional(readOnly = true)
    public ImportPreview preview(MultipartFile file) {
        List<ImportRow> rows = parse(file);
        int selectable = 0;
        int invalid = 0;
        int newDishes = 0;
        int duplicateDishes = 0;
        for (ImportRow row : rows) {
            if ("invalid".equals(row.status())) invalid++;
            else selectable++;
            newDishes += row.newCount();
            duplicateDishes += row.duplicateCount();
        }
        return new ImportPreview(rows.size(), selectable, invalid, newDishes, duplicateDishes, rows);
    }

    /**
     * @param rowIndexes 需要导入的 Excel 物理行号（1 开始，含表头）。为空时导入全部有效行。
     */
    @Transactional
    public ImportResult importRows(MultipartFile file, List<Integer> rowIndexes) {
        List<ImportRow> parsed = parse(file);
        Set<Integer> selected = rowIndexes == null || rowIndexes.isEmpty()
                ? null : new LinkedHashSet<>(rowIndexes);
        int importedRows = 0;
        int importedDishes = 0;
        int createdCanteens = 0;
        int skippedRows = 0;
        int skippedDishes = 0;
        List<String> messages = new ArrayList<>();

        Map<String, Canteen> canteenCache = new LinkedHashMap<>();
        for (Canteen canteen : canteens.findAll()) canteenCache.put(canteen.getName(), canteen);
        Set<String> known = existingDishKeys();

        for (ImportRow row : parsed) {
            if (selected != null && !selected.contains(row.rowIndex())) continue;
            if ("invalid".equals(row.status())) {
                skippedRows++;
                messages.add("第 " + row.rowIndex() + " 行：" + row.message());
                continue;
            }
            Canteen canteen = canteenCache.get(row.canteen());
            if (canteen == null) {
                canteen = new Canteen();
                canteen.setName(row.canteen());
                canteen.setLocation(blankToNull(row.campus()));
                canteen = canteens.save(canteen);
                canteenCache.put(row.canteen(), canteen);
                createdCanteens++;
            }
            int rowImported = 0;
            for (ImportDish item : row.dishes()) {
                String key = dishKey(canteen.getId(), row.stall(), item.name());
                if (known.contains(key)) {
                    skippedDishes++;
                    continue;
                }
                Dish dish = new Dish();
                dish.setCanteen(canteen);
                dish.setName(item.name());
                dish.setCampus(trimToEmpty(row.campus()));
                dish.setFloor(trimToEmpty(row.floor()));
                dish.setStall(trimToEmpty(row.stall()));
                dish.setFlavor(blankToNull(row.flavor()));
                dish.setReferencePrice(blankToNull(row.referencePrice()));
                dish.setPrice(parsePrice(row.referencePrice()));
                dish.setRecommendation(blankToNull(row.recommendation()));
                dish.setDataNature(row.dataNature() == null || row.dataNature().isBlank()
                        ? "清单导入" : row.dataNature().trim());
                dish.setRemark(blankToNull(row.remark()));
                dishes.save(dish);
                known.add(key);
                rowImported++;
            }
            if (rowImported > 0) importedRows++;
            importedDishes += rowImported;
        }
        return new ImportResult(importedRows, importedDishes, createdCanteens,
                skippedDishes, skippedRows, messages);
    }

    private List<ImportRow> parse(MultipartFile file) {
        if (file == null || file.isEmpty()) throw BusinessException.badRequest("请选择 Excel 文件");
        try (Workbook workbook = WorkbookFactory.create(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            Row header = sheet.getRow(sheet.getFirstRowNum());
            if (header == null) throw BusinessException.badRequest("Excel 内容为空");
            Map<String, Integer> columns = columns(header);
            if (!columns.containsKey("canteen") || !columns.containsKey("dish")) {
                throw BusinessException.badRequest("首行需包含「食堂/区域」和「菜品明细」两列");
            }
            Map<String, Canteen> canteenCache = new LinkedHashMap<>();
            for (Canteen canteen : canteens.findAll()) canteenCache.put(canteen.getName(), canteen);
            Set<String> seen = existingDishKeys();

            DataFormatter formatter = new DataFormatter();
            List<ImportRow> rows = new ArrayList<>();
            for (int index = header.getRowNum() + 1; index <= sheet.getLastRowNum(); index++) {
                Row row = sheet.getRow(index);
                if (row == null) continue;
                String canteenName = cell(formatter, row, columns.get("canteen"));
                List<String> dishNames = splitDishes(cell(formatter, row, columns.get("dish")));
                if (canteenName.isBlank() && dishNames.isEmpty()) continue;

                String campus = cell(formatter, row, columns.get("campus"));
                String floor = cell(formatter, row, columns.get("floor"));
                String stall = cell(formatter, row, columns.get("stall"));
                String flavor = cell(formatter, row, columns.get("flavor"));
                String referencePrice = cell(formatter, row, columns.get("referencePrice"));
                String recommendation = cell(formatter, row, columns.get("recommendation"));
                String dataNature = cell(formatter, row, columns.get("dataNature"));
                String remark = cell(formatter, row, columns.get("remark"));
                int excelRow = index + 1;

                String status;
                String message;
                List<ImportDish> items = new ArrayList<>();
                int newCount = 0;
                int duplicateCount = 0;
                if (canteenName.isBlank()) {
                    status = "invalid";
                    message = "缺少食堂/区域";
                } else if (dishNames.isEmpty()) {
                    status = "invalid";
                    message = "缺少菜品明细";
                } else {
                    Canteen existingCanteen = canteenCache.get(canteenName);
                    for (String dishName : dishNames) {
                        // 新食堂在预览阶段还没有 id，用食堂名参与去重，保证同一份文件内的重复行也能被识别
                        String key = existingCanteen == null
                                ? "new|" + canteenName + "|" + trimToEmpty(stall) + "|" + dishName
                                : dishKey(existingCanteen.getId(), stall, dishName);
                        boolean duplicate = seen.contains(key);
                        if (duplicate) duplicateCount++;
                        else {
                            newCount++;
                            seen.add(key);
                        }
                        items.add(new ImportDish(dishName, duplicate ? "duplicate" : "new"));
                    }
                    if (newCount == 0) {
                        status = "duplicate";
                        message = "全部菜品已存在，导入时会跳过";
                    } else if (duplicateCount > 0) {
                        status = "partial";
                        message = "新增 " + newCount + " 道，重复 " + duplicateCount + " 道";
                    } else {
                        status = "ok";
                        message = "新增 " + newCount + " 道";
                    }
                }
                rows.add(new ImportRow(excelRow, campus, canteenName, floor, stall, flavor, referencePrice,
                        recommendation, dataNature, remark, items, newCount, duplicateCount, status, message));
            }
            return rows;
        } catch (IOException exception) {
            throw BusinessException.badRequest("Excel 读取失败，请使用有效的 xlsx 或 xls 文件");
        }
    }

    private Set<String> existingDishKeys() {
        Set<String> keys = new LinkedHashSet<>();
        for (Dish dish : dishes.findAll()) {
            keys.add(dishKey(dish.getCanteen().getId(), dish.getStall(), dish.getName()));
        }
        return keys;
    }

    private Map<String, Integer> columns(Row header) {
        Map<String, Integer> columns = new LinkedHashMap<>();
        DataFormatter formatter = new DataFormatter();
        for (Cell cell : header) {
            String field = HEADER_ALIASES.get(normalizeHeader(formatter.formatCellValue(cell)));
            if (field != null && !columns.containsKey(field)) {
                columns.put(field, cell.getColumnIndex());
            }
        }
        return columns;
    }

    private String cell(DataFormatter formatter, Row row, Integer column) {
        if (column == null) return "";
        return formatter.formatCellValue(row.getCell(column)).trim();
    }

    private List<String> splitDishes(String text) {
        List<String> names = new ArrayList<>();
        if (text == null || text.isBlank()) return names;
        String normalized = text.replace("　", " ");
        for (String separator : DISH_SEPARATORS) normalized = normalized.replace(separator, "|");
        String[] parts = normalized.split("\\|");
        Set<String> unique = new LinkedHashSet<>();
        for (String part : parts) {
            String name = cleanDishName(part);
            if (!name.isEmpty()) unique.add(name);
        }
        names.addAll(unique);
        return names;
    }

    private String cleanDishName(String raw) {
        String name = raw == null ? "" : raw.trim();
        name = name.replaceAll("^[等\\s·\\-—]+", "");
        name = name.replaceAll("[等\\s·\\-—]+$", "");
        name = name.replaceAll("\\s+", " ");
        if (name.length() > 64) name = name.substring(0, 64);
        return name;
    }

    private BigDecimal parsePrice(String text) {
        if (text == null || text.isBlank()) return null;
        Matcher matcher = PRICE_NUMBER.matcher(text);
        if (!matcher.find()) return null;
        try {
            return new BigDecimal(matcher.group(1));
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private String dishKey(Long canteenId, String stall, String name) {
        return canteenId + "|" + trimToEmpty(stall) + "|" + name;
    }

    private static String normalizeHeader(String value) {
        return value == null ? "" : value.replaceAll("\\s+", "").trim();
    }

    private String trimToEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record ImportDish(String name, String status) {}

    public record ImportRow(int rowIndex, String campus, String canteen, String floor, String stall,
                            String flavor, String referencePrice, String recommendation, String dataNature,
                            String remark, List<ImportDish> dishes, int newCount, int duplicateCount,
                            String status, String message) {}

    public record ImportPreview(int totalRows, int selectableRows, int invalidRows,
                                int newDishes, int duplicateDishes, List<ImportRow> rows) {}

    public record ImportResult(int importedRows, int importedDishes, int createdCanteens,
                               int skippedDishes, int skippedRows, List<String> messages) {}
}
