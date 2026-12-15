package com.sacl.controller;

import com.sacl.model.ImpactTest;
import com.sacl.model.MicroStructureAnalysis;
import com.sacl.model.MicroTensileTest;
import com.sacl.model.QcRegister;
import com.sacl.model.RecordStatus;
import com.sacl.model.PartName;
import com.sacl.repository.PartNameRepository;
import com.sacl.repository.ImpactTestRepository;
import com.sacl.repository.MicroStructureRepository;
import com.sacl.repository.MicroTensileRepository;
import com.sacl.repository.QcRegisterRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final QcRegisterRepository qcRepo;
    private final MicroStructureRepository microRepo;
    private final MicroTensileRepository tensileRepo;
    private final ImpactTestRepository impactRepo;
    private final PartNameRepository partNameRepo;
    private final ObjectMapper objectMapper;

    private boolean hasValue(String s) {
        return s != null && !s.trim().isEmpty();
    }

    private boolean equalsTrimmed(String s1, String s2) {
        if (s1 == null || s2 == null) return false;
        return s1.trim().equalsIgnoreCase(s2.trim());
    }

    private boolean matchesAny(String value, String... filters) {
        if (value == null) return false;
        String v = value.toLowerCase();
        for (String f : filters) {
            if (hasValue(f) && v.contains(f.trim().toLowerCase())) return true;
        }
        return false;
    }

    @GetMapping("/search")
    public ResponseEntity<Map<String, Object>> search(
            @RequestParam(required = false) String partName,
            @RequestParam(required = false) String dateCode,
            @RequestParam(required = false) String heatCode,
            @RequestParam(required = false) String disa) {

        boolean anyFilter = hasValue(partName) || hasValue(dateCode) || hasValue(heatCode) || hasValue(disa);

        // QC Register
        List<QcRegister> qc = qcRepo.findAll().stream()
            .filter(r -> (!hasValue(partName) || matchesAny(r.getPartName(), partName)) &&
                         (!hasValue(dateCode) || matchesAny(r.getDateCode(), dateCode)) &&
                         (!hasValue(heatCode) || matchesAny(r.getHeatCode(), heatCode)) &&
                         (!hasValue(disa) || matchesAny(r.getDisa(), disa)))
            .collect(Collectors.toList());

        // Micro Structure
        List<MicroStructureAnalysis> micro = microRepo.findAll().stream()
            .filter(r -> (!hasValue(partName) || matchesAny(r.getPartName(), partName)) &&
                         (!hasValue(dateCode) || matchesAny(r.getDateCode(), dateCode)) &&
                         (!hasValue(heatCode) || matchesAny(r.getHeatCode(), heatCode)) &&
                         (!hasValue(disa) || matchesAny(r.getDisa(), disa)))
            .collect(Collectors.toList());

        // Tensile Test
        List<MicroTensileTest> tensile = tensileRepo.findAll().stream()
            .filter(r -> (!hasValue(partName) || matchesAny(r.getItem(), partName)) &&
                         (!hasValue(dateCode) || matchesAny(r.getDateCode(), dateCode)) &&
                         (!hasValue(heatCode) || matchesAny(r.getHeatCode(), heatCode)) &&
                         (!hasValue(disa) || matchesAny(r.getDisa(), disa)))
            .collect(Collectors.toList());

        // Impact Test
        List<ImpactTest> impact = impactRepo.findAll().stream()
            .filter(r -> (!hasValue(partName) || matchesAny(r.getPartName(), partName)) &&
                         (!hasValue(dateCode) || matchesAny(r.getDateCode(), dateCode)) &&
                         (!hasValue(disa) || matchesAny(r.getDisa(), disa)))
            .collect(Collectors.toList());

        // Sort all lists by createdAt descending (latest entry first)
        qc.sort((a, b) -> {
            if (a.getCreatedAt() != null && b.getCreatedAt() != null) {
                int cmp = b.getCreatedAt().compareTo(a.getCreatedAt());
                if (cmp != 0) return cmp;
            } else if (a.getCreatedAt() != null) return -1;
            else if (b.getCreatedAt() != null) return 1;
            return Long.compare(b.getId() != null ? b.getId() : 0, a.getId() != null ? a.getId() : 0);
        });
        micro.sort((a, b) -> {
            if (a.getCreatedAt() != null && b.getCreatedAt() != null) {
                int cmp = b.getCreatedAt().compareTo(a.getCreatedAt());
                if (cmp != 0) return cmp;
            } else if (a.getCreatedAt() != null) return -1;
            else if (b.getCreatedAt() != null) return 1;
            return Long.compare(b.getId() != null ? b.getId() : 0, a.getId() != null ? a.getId() : 0);
        });
        tensile.sort((a, b) -> {
            if (a.getCreatedAt() != null && b.getCreatedAt() != null) {
                int cmp = b.getCreatedAt().compareTo(a.getCreatedAt());
                if (cmp != 0) return cmp;
            } else if (a.getCreatedAt() != null) return -1;
            else if (b.getCreatedAt() != null) return 1;
            return Long.compare(b.getId() != null ? b.getId() : 0, a.getId() != null ? a.getId() : 0);
        });
        impact.sort((a, b) -> {
            if (a.getCreatedAt() != null && b.getCreatedAt() != null) {
                int cmp = b.getCreatedAt().compareTo(a.getCreatedAt());
                if (cmp != 0) return cmp;
            } else if (a.getCreatedAt() != null) return -1;
            else if (b.getCreatedAt() != null) return 1;
            return Long.compare(b.getId() != null ? b.getId() : 0, a.getId() != null ? a.getId() : 0);
        });

        Map<String, Object> results = new HashMap<>();
        results.put("qcRegister", qc);
        results.put("microStructure", micro);
        results.put("microTensile", tensile);
        results.put("impactTest", impact);

        return ResponseEntity.ok(results);
    }

    @GetMapping("/material-test-report")
    public ResponseEntity<Map<String, Object>> getMaterialTestReport(
            @RequestParam String partName,
            @RequestParam String dateCode) {

        final String cleanPartName = partName != null ? partName.trim() : "";
        final String cleanDateCode = dateCode != null ? dateCode.trim() : "";

        // Flexible case-insensitive, trimmed lookup for PartName master data
        PartName part = partNameRepo.findAll().stream()
            .filter(p -> p.getName() != null && equalsTrimmed(p.getName(), cleanPartName))
            .findFirst()
            .orElseGet(() -> partNameRepo.findByName(partName));
        
        // 1. Fetch QC Register records (matching Part Name & Date Code)
        List<QcRegister> qcRecords = qcRepo.findAll().stream()
            .filter(r -> r.getPartName() != null && equalsTrimmed(r.getPartName(), cleanPartName) &&
                         r.getDateCode() != null && equalsTrimmed(r.getDateCode(), cleanDateCode))
            .collect(Collectors.toList());

        // 2. Fetch Micro Structure records (matching Part Name & Date Code)
        List<MicroStructureAnalysis> microRecords = microRepo.findAll().stream()
            .filter(r -> r.getPartName() != null && equalsTrimmed(r.getPartName(), cleanPartName) &&
                         r.getDateCode() != null && equalsTrimmed(r.getDateCode(), cleanDateCode))
            .collect(Collectors.toList());

        // 3. Fetch Tensile records (matching Part Name & Date Code)
        List<MicroTensileTest> tensileRecords = tensileRepo.findAll().stream()
            .filter(r -> r.getItem() != null && equalsTrimmed(r.getItem(), cleanPartName) &&
                         r.getDateCode() != null && equalsTrimmed(r.getDateCode(), cleanDateCode))
            .collect(Collectors.toList());

        // 4. Fetch Impact records (matching Part Name & Date Code)
        List<ImpactTest> impactRecords = impactRepo.findAll().stream()
            .filter(r -> r.getPartName() != null && equalsTrimmed(r.getPartName(), cleanPartName) &&
                         r.getDateCode() != null && equalsTrimmed(r.getDateCode(), cleanDateCode))
            .collect(Collectors.toList());

        // Chemistry values lists
        List<String> listC = new ArrayList<>();
        List<String> listSi = new ArrayList<>();
        List<String> listMn = new ArrayList<>();
        List<String> listP = new ArrayList<>();
        List<String> listS = new ArrayList<>();
        List<String> listCu = new ArrayList<>();
        List<String> listCr = new ArrayList<>();
        List<String> listSn = new ArrayList<>();
        List<String> listMg = new ArrayList<>();

        for (QcRegister r : qcRecords) {
            if (hasValue(r.getCompositionC())) listC.add(r.getCompositionC());
            if (hasValue(r.getCompositionSi())) listSi.add(r.getCompositionSi());
            if (hasValue(r.getCompositionMn())) listMn.add(r.getCompositionMn());
            if (hasValue(r.getCompositionP())) listP.add(r.getCompositionP());
            if (hasValue(r.getCompositionS())) listS.add(r.getCompositionS());
            if (hasValue(r.getCompositionCu())) listCu.add(r.getCompositionCu());
            if (hasValue(r.getCompositionCr())) listCr.add(r.getCompositionCr());
            if (hasValue(r.getCompositionSn())) listSn.add(r.getCompositionSn());
            if (hasValue(r.getCompositionMgFirst())) listMg.add(r.getCompositionMgFirst());
            if (hasValue(r.getCompositionMgLast())) listMg.add(r.getCompositionMgLast());
        }

        // Microstructure values
        List<String> graphiteTypes = new ArrayList<>();
        List<String> listSize = new ArrayList<>();
        List<String> listFerrite = new ArrayList<>();
        List<String> listNodularity = new ArrayList<>();
        List<String> listNoduleCount = new ArrayList<>();
        List<String> listPearlite = new ArrayList<>();

        for (MicroStructureAnalysis r : microRecords) {
            if (hasValue(r.getGraphiteType())) graphiteTypes.add(r.getGraphiteType());
            if (hasValue(r.getSize())) listSize.add(r.getSize());
            if (r.getSizeMin() != null) listSize.add(r.getSizeMin().toString());
            if (r.getSizeMax() != null) listSize.add(r.getSizeMax().toString());
            
            if (hasValue(r.getFerritePercent())) listFerrite.add(r.getFerritePercent());
            if (r.getFerritePercentMin() != null) listFerrite.add(r.getFerritePercentMin().toString());
            if (r.getFerritePercentMax() != null) listFerrite.add(r.getFerritePercentMax().toString());

            if (hasValue(r.getNodularityPercent())) listNodularity.add(r.getNodularityPercent());
            if (hasValue(r.getCountNosPerMm2())) listNoduleCount.add(r.getCountNosPerMm2());
            if (r.getCountNosPerMm2Min() != null) listNoduleCount.add(r.getCountNosPerMm2Min().toString());
            if (r.getCountNosPerMm2Max() != null) listNoduleCount.add(r.getCountNosPerMm2Max().toString());

            if (hasValue(r.getPearlitePercent())) listPearlite.add(r.getPearlitePercent());
            if (r.getPearlitePercentMin() != null) listPearlite.add(r.getPearlitePercentMin().toString());
            if (r.getPearlitePercentMax() != null) listPearlite.add(r.getPearlitePercentMax().toString());
            
            // Extract from JSON locationValues if present
            extractJsonValues(r.getLocationValues(), "size", listSize);
            extractJsonValues(r.getLocationValues(), "sizeMin", listSize);
            extractJsonValues(r.getLocationValues(), "sizeMax", listSize);
            extractJsonValues(r.getLocationValues(), "ferritePercent", listFerrite);
            extractJsonValues(r.getLocationValues(), "ferritePercentMin", listFerrite);
            extractJsonValues(r.getLocationValues(), "ferritePercentMax", listFerrite);
            extractJsonValues(r.getLocationValues(), "nodularityPercent", listNodularity);
            extractJsonValues(r.getLocationValues(), "countNosPerMm2", listNoduleCount);
            extractJsonValues(r.getLocationValues(), "countNosPerMm2Min", listNoduleCount);
            extractJsonValues(r.getLocationValues(), "countNosPerMm2Max", listNoduleCount);
            extractJsonValues(r.getLocationValues(), "pearlitePercent", listPearlite);
            extractJsonValues(r.getLocationValues(), "pearlitePercentMin", listPearlite);
            extractJsonValues(r.getLocationValues(), "pearlitePercentMax", listPearlite);
        }

        // Tensile values
        List<String> listTensile = new ArrayList<>();
        List<String> listYield02 = new ArrayList<>();
        List<String> listYield05 = new ArrayList<>();
        List<String> listElongation = new ArrayList<>();
        for (MicroTensileTest r : tensileRecords) {
            if (hasValue(r.getTensileStrength())) listTensile.add(r.getTensileStrength());
            if (hasValue(r.getYieldStrength02())) listYield02.add(r.getYieldStrength02());
            if (hasValue(r.getYieldStrength05())) listYield05.add(r.getYieldStrength05());
            if (hasValue(r.getElongationPercent())) listElongation.add(r.getElongationPercent());
            // Extract from JSON locationValues if present
            extractJsonValues(r.getLocationValues(), "tensileStrength", listTensile);
            extractJsonValues(r.getLocationValues(), "yieldStrength02", listYield02);
            extractJsonValues(r.getLocationValues(), "yieldStrength05", listYield05);
            extractJsonValues(r.getLocationValues(), "elongationPercent", listElongation);
        }

        // Impact values (Un-notched & U-notched)
        List<String> listImpactUnnotch = new ArrayList<>();
        List<String> listImpactUnotch = new ArrayList<>();
        for (ImpactTest r : impactRecords) {
            if (hasValue(r.getLocationValues())) {
                extractImpactJsonValues(r.getLocationValues(), "Unnotch", listImpactUnnotch);
                extractImpactJsonValues(r.getLocationValues(), "Unotch", listImpactUnotch);
            } else {
                String notch = r.getNotchType() != null ? r.getNotchType().trim().toLowerCase() : "";
                List<String> target = null;
                if (notch.contains("unnotch") || notch.contains("un-notch")) {
                    target = listImpactUnnotch;
                } else if (notch.contains("unotch") || notch.contains("u-notch")) {
                    target = listImpactUnotch;
                }
                if (target != null) {
                    if (hasValue(r.getObservedValue1())) target.add(r.getObservedValue1());
                    if (hasValue(r.getObservedValue2())) target.add(r.getObservedValue2());
                    if (hasValue(r.getObservedValue3())) target.add(r.getObservedValue3());
                }
            }
        }

        // Calculate min/max observed
        Double[] minMaxC = getMinMaxOfStrings(listC);
        Double[] minMaxSi = getMinMaxOfStrings(listSi);
        Double[] minMaxMn = getMinMaxOfStrings(listMn);
        Double[] minMaxP = getMinMaxOfStrings(listP);
        Double[] minMaxS = getMinMaxOfStrings(listS);
        Double[] minMaxCu = getMinMaxOfStrings(listCu);
        Double[] minMaxCr = getMinMaxOfStrings(listCr);
        Double[] minMaxSn = getMinMaxOfStrings(listSn);
        Double[] minMaxMg = getMinMaxOfStrings(listMg);
        Double[] minMaxSize = getMinMaxOfStrings(listSize);
        Double[] minMaxFerrite = getMinMaxOfStrings(listFerrite);
        Double[] minMaxNodularity = getMinMaxOfStrings(listNodularity);
        Double[] minMaxNoduleCount = getMinMaxOfStrings(listNoduleCount);
        Double[] minMaxPearlite = getMinMaxOfStrings(listPearlite);
        Double[] minMaxTensile = getMinMaxOfStrings(listTensile);
        Double[] minMaxYield02 = getMinMaxOfStrings(listYield02);
        Double[] minMaxYield05 = getMinMaxOfStrings(listYield05);
        Double[] minMaxElongation = getMinMaxOfStrings(listElongation);
        Double[] minMaxImpactUnnotch = getMinMaxOfStrings(listImpactUnnotch);
        Double[] minMaxImpactUnotch = getMinMaxOfStrings(listImpactUnotch);

        // Deduplicate and join graphite types
        String observedGraphite = graphiteTypes.stream()
            .filter(this::hasValue)
            .map(String::trim)
            .distinct()
            .collect(Collectors.joining(", "));

        // Build Response
        Map<String, Object> observedValues = new HashMap<>();
        observedValues.put("c", minMaxMap(minMaxC));
        observedValues.put("si", minMaxMap(minMaxSi));
        observedValues.put("mn", minMaxMap(minMaxMn));
        observedValues.put("p", minMaxMap(minMaxP));
        observedValues.put("s", minMaxMap(minMaxS));
        observedValues.put("cu", minMaxMap(minMaxCu));
        observedValues.put("cr", minMaxMap(minMaxCr));
        observedValues.put("sn", minMaxMap(minMaxSn));
        observedValues.put("mg", minMaxMap(minMaxMg));
        observedValues.put("graphiteType", observedGraphite);
        observedValues.put("size", minMaxMap(minMaxSize));
        observedValues.put("ferritePercent", minMaxMap(minMaxFerrite));
        observedValues.put("nodularity", minMaxMap(minMaxNodularity));
        observedValues.put("noduleCount", minMaxMap(minMaxNoduleCount));
        observedValues.put("pearlitePercent", minMaxMap(minMaxPearlite));
        observedValues.put("tensileStrength", minMaxMap(minMaxTensile));
        observedValues.put("yieldStrength02", minMaxMap(minMaxYield02));
        observedValues.put("yieldStrength05", minMaxMap(minMaxYield05));
        observedValues.put("elongationPercent", minMaxMap(minMaxElongation));
        observedValues.put("impactUnnotch", minMaxMap(minMaxImpactUnnotch));
        observedValues.put("impactUnotch", minMaxMap(minMaxImpactUnotch));

        // Generate deterministic report number and issue date
        int reportNo = Math.abs((partName + "_" + dateCode).hashCode()) % 10000;
        String issueDate = qcRecords.isEmpty() 
            ? java.time.LocalDate.now().toString() 
            : (qcRecords.get(0).getDate() != null ? qcRecords.get(0).getDate().toString() : java.time.LocalDate.now().toString());

        Map<String, Object> response = new HashMap<>();
        response.put("partMetadata", part);
        response.put("observedValues", observedValues);
        response.put("reportNo", reportNo);
        response.put("issueDate", issueDate);

        return ResponseEntity.ok(response);
    }

    private Map<String, Object> minMaxMap(Double[] minMax) {
        Map<String, Object> map = new HashMap<>();
        map.put("min", minMax[0]);
        map.put("max", minMax[1]);
        return map;
    }

    private Double[] getMinMaxOfStrings(List<String> values) {
        if (values == null || values.isEmpty()) {
            return new Double[]{null, null};
        }
        Double min = null;
        Double max = null;
        for (String valStr : values) {
            if (valStr == null || valStr.trim().isEmpty()) {
                continue;
            }
            String str = valStr.trim();
            if (str.contains("-") && !str.startsWith("-")) {
                String[] parts = str.split("-");
                if (parts.length == 2) {
                    try {
                        double low = Double.parseDouble(parts[0].trim());
                        double high = Double.parseDouble(parts[1].trim());
                        if (min == null || low < min) min = low;
                        if (max == null || high > max) max = high;
                    } catch (NumberFormatException e) {
                        // ignore
                    }
                }
            } else {
                try {
                    double num = Double.parseDouble(str);
                    if (min == null || num < min) min = num;
                    if (max == null || num > max) max = num;
                } catch (NumberFormatException e) {
                    // ignore
                }
            }
        }
        return new Double[]{min, max};
    }

    private void extractJsonValues(String json, String fieldKey, List<String> targetList) {
        if (json == null || json.trim().isEmpty()) return;
        try {
            com.fasterxml.jackson.databind.JsonNode root = objectMapper.readTree(json);
            if (root.isObject()) {
                java.util.Iterator<Map.Entry<String, com.fasterxml.jackson.databind.JsonNode>> fields = root.fields();
                while (fields.hasNext()) {
                    Map.Entry<String, com.fasterxml.jackson.databind.JsonNode> entry = fields.next();
                    com.fasterxml.jackson.databind.JsonNode locationNode = entry.getValue();
                    if (locationNode.isObject() && locationNode.has(fieldKey)) {
                        com.fasterxml.jackson.databind.JsonNode valNode = locationNode.get(fieldKey);
                        if (!valNode.isNull()) {
                            targetList.add(valNode.asText());
                        }
                    }
                }
            }
        } catch (Exception e) {
            // ignore
        }
    }

    private void extractImpactJsonValues(String json, String targetNotchKey, List<String> targetList) {
        if (json == null || json.trim().isEmpty()) return;
        try {
            com.fasterxml.jackson.databind.JsonNode root = objectMapper.readTree(json);
            if (root.isObject()) {
                java.util.Iterator<Map.Entry<String, com.fasterxml.jackson.databind.JsonNode>> locs = root.fields();
                while (locs.hasNext()) {
                    com.fasterxml.jackson.databind.JsonNode locNode = locs.next().getValue();
                    if (locNode.isObject()) {
                        java.util.Iterator<Map.Entry<String, com.fasterxml.jackson.databind.JsonNode>> notches = locNode.fields();
                        while (notches.hasNext()) {
                            Map.Entry<String, com.fasterxml.jackson.databind.JsonNode> notchEntry = notches.next();
                            String notchName = notchEntry.getKey().replace("-", "").trim();
                            if (notchName.equalsIgnoreCase(targetNotchKey)) {
                                com.fasterxml.jackson.databind.JsonNode valObj = notchEntry.getValue();
                                if (valObj.isObject()) {
                                    for (String k : new String[]{"v1", "v2", "v3", "observedValue1", "observedValue2", "observedValue3"}) {
                                        if (valObj.has(k) && !valObj.get(k).isNull()) {
                                            String txt = valObj.get(k).asText();
                                            if (hasValue(txt)) targetList.add(txt);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            // ignore
        }
    }
}
