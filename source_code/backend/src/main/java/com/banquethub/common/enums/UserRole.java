package com.banquethub.common.enums;

import com.banquethub.modules.users.entity.Role;

public enum UserRole {
    ROLE_USER(Role.ROLE_USER, "USER", "Khách hàng thành viên", false),
    ROLE_EMPLOYEE(Role.ROLE_EMPLOYEE, "EMPLOYEE", "Nhân viên điều phối", false),
    ROLE_ADMIN(Role.ROLE_ADMIN, "ADMIN", "Quản trị viên", true);

    private final Role entityRole;
    private final String shortName;
    private final String displayName;
    private final boolean requiresPasswordChangeOtp;

    UserRole(Role entityRole, String shortName, String displayName, boolean requiresPasswordChangeOtp) {
        this.entityRole = entityRole;
        this.shortName = shortName;
        this.displayName = displayName;
        this.requiresPasswordChangeOtp = requiresPasswordChangeOtp;
    }

    public Role getEntityRole() {
        return entityRole;
    }

    public String getAuthority() {
        return name();
    }

    public String getShortName() {
        return shortName;
    }

    public String getDisplayName() {
        return displayName;
    }

    public boolean requiresPasswordChangeOtp() {
        return requiresPasswordChangeOtp;
    }

    public static UserRole fromEntityRole(Role role) {
        if (role == null) {
            return ROLE_USER;
        }
        for (UserRole value : values()) {
            if (value.entityRole == role) {
                return value;
            }
        }
        return ROLE_USER;
    }
}
