package com.careernestVRP.backend.dto;

public class ForgotPasswordRequest {
    private String channel; // "EMAIL" or "PHONE" (optional, defaults to EMAIL if email present)
    private String email;
    private String phone;

    public String getChannel() {
        return channel;
    }

    public void setChannel(String channel) {
        this.channel = channel;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }
}
