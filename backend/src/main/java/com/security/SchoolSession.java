package com.security;

import com.account.AccountView;
import java.util.UUID;

public record SchoolSession(AccountView user, UUID sessionId) {}
