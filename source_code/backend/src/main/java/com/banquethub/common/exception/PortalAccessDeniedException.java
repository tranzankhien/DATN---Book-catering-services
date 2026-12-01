package com.banquethub.common.exception;

public class PortalAccessDeniedException extends RuntimeException {
    public PortalAccessDeniedException(String message) {
        super(message);
    }
}
