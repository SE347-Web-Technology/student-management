package com.account;

import com.fasterxml.jackson.annotation.JsonIgnore;

public record AccountView(long id, String username, String fullName, String role,
                          Long linkedId, boolean isActive) {
    public boolean hasRequiredProfile() {
        return "GIAO_VU".equals(role) || linkedId != null;
    }

    @JsonIgnore
    public boolean isTeacher() {
        return "GIAO_VIEN".equals(role);
    }

    @JsonIgnore
    public boolean isParent() {
        return "PHU_HUYNH".equals(role);
    }
}
