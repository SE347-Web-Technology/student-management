package com.discipline;

import com.student.HocSinhRepository;
import com.catalog.LopRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DisciplineService {

    private final KyLuatRepository kyLuatRepo;
    private final HocSinhRepository hocSinhRepo;
    private final LopRepository lopRepo;

    public List<Map<String, Object>> getDisciplines(Long hocsinhId, String loai) {
        List<KyLuat> list;
        if (hocsinhId != null && loai != null) list = kyLuatRepo.findByHocsinhIdAndLoai(hocsinhId, loai);
        else if (hocsinhId != null) list = kyLuatRepo.findByHocsinhId(hocsinhId);
        else if (loai != null)      list = kyLuatRepo.findByLoai(loai);
        else                        list = kyLuatRepo.findAll();

        return list.stream().map(this::enrich).collect(Collectors.toList());
    }

    public Map<String, Object> create(KyLuat body) {
        // nguoi_ghinhan_id NOT NULL — dùng tạm id=1 (GIAO_VU) cho đến khi SV4 tích hợp JWT
        if (body.getNguoiGhinhanId() == null) body.setNguoiGhinhanId(1L);
        return enrich(kyLuatRepo.save(body));
    }

    private Map<String, Object> enrich(KyLuat kl) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", kl.getId());
        m.put("hocsinhId", kl.getHocsinhId());
        hocSinhRepo.findById(kl.getHocsinhId()).ifPresent(hs -> {
            m.put("hoTen", hs.getHoTen());
            if (hs.getLopId() != null)
                lopRepo.findById(hs.getLopId()).ifPresent(lop -> m.put("tenLop", lop.getTenLop()));
        });
        m.put("loai", kl.getLoai());
        m.put("noiDung", kl.getNoiDung());
        m.put("hinhThuc", kl.getHinhThuc());
        m.put("ngayGhinhan", kl.getNgayGhinhan());
        return m;
    }
}
