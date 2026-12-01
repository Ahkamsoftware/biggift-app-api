
# Security Guidelines

## Overview
This document outlines the security measures implemented in the CorporateGifts Pro application and provides guidelines for maintaining security best practices.

## ⚠️ CRITICAL SECURITY WARNINGS

### Admin Panel Authentication
**CURRENT STATUS: INSECURE - DEVELOPMENT ONLY**

The current admin panel uses mock authentication that accepts any email/password combination. This is completely insecure and **MUST NOT** be used in production.

**Required Action:** Implement proper authentication via Supabase integration before production deployment.

## Security Measures Implemented

### 1. Input Validation & Sanitization
- **Contact Forms**: All user inputs are sanitized to prevent XSS attacks
- **Admin Forms**: Comprehensive validation using Zod schemas
- **Search Functionality**: Search terms are sanitized to prevent injection attacks
- **URL Validation**: Image URLs are validated to prevent malicious content

### 2. Rate Limiting
- **Contact Form**: 3 attempts per 5 minutes per email address
- **Memory Management**: Automatic cleanup of old rate limit entries

### 3. Client-Side Storage Security
- **Data Obfuscation**: Cart data is obfuscated (not encrypted)
- **Data Validation**: Cart items are validated on storage and retrieval
- **Size Limits**: 50KB limit on stored data to prevent DoS
- **Corruption Handling**: Automatic cleanup of corrupted data

### 4. XSS Prevention
- **HTML Escaping**: All dynamic content is properly escaped
- **Content Security**: No `dangerouslySetInnerHTML` usage
- **Input Filtering**: Removal of script tags and event handlers

### 5. Error Handling
- **Secure Error Boundary**: Errors don't expose sensitive information
- **Safe Error IDs**: Non-revealing error reference codes
- **Development vs Production**: Different error handling strategies

## Security Validations

### Form Validation Rules
- **Product Names**: Only alphanumeric, spaces, and safe punctuation
- **Prices**: Numeric validation with reasonable limits (0.01 - 999,999)
- **Descriptions**: Length limits and content sanitization
- **Stock**: Numeric validation (0 - 99,999)
- **Categories**: Whitelist-based validation

### Data Limits
- **Product Names**: 100 characters max
- **Descriptions**: 500 characters max
- **Cart Items**: 100 items max per cart
- **Search Terms**: 100 characters max
- **Storage Data**: 50KB max per item

## Known Security Limitations

### Client-Side Only Security
- **No Real Encryption**: Data obfuscation is not cryptographically secure
- **No Server Validation**: All validation happens client-side
- **Local Storage**: Data persists in browser localStorage

### Missing Security Features
- **No HTTPS Enforcement**: Requires proper deployment configuration
- **No CSRF Protection**: Would require backend implementation
- **No SQL Injection Protection**: Not applicable to current architecture
- **No Rate Limiting on Backend**: Client-side only implementation

## Production Deployment Requirements

### BEFORE PRODUCTION DEPLOYMENT:

1. **✅ REQUIRED: Implement Proper Authentication**
   - Connect Supabase for user authentication
   - Implement role-based access control (RBAC)
   - Remove mock admin authentication

2. **✅ REQUIRED: Backend Security**
   - Server-side input validation
   - Proper database security (RLS with Supabase)
   - API rate limiting
   - CSRF protection

3. **✅ REQUIRED: HTTPS Configuration**
   - SSL/TLS certificate
   - Secure cookie settings
   - Content Security Policy headers

4. **✅ REQUIRED: Environment Security**
   - Secure environment variables
   - API key management
   - Database connection security

## Development Guidelines

### When Adding New Features:
1. **Validate All Inputs**: Use Zod schemas for validation
2. **Sanitize User Data**: Use `sanitizeInput()` for all user inputs
3. **Limit Data Sizes**: Implement reasonable limits on all data
4. **Test Error Conditions**: Ensure errors don't leak sensitive data
5. **Document Security Considerations**: Update this document

### Security Code Review Checklist:
- [ ] All user inputs are validated and sanitized
- [ ] No sensitive data in error messages
- [ ] Proper data size limits implemented
- [ ] XSS prevention measures in place
- [ ] No hardcoded secrets or credentials
- [ ] Error boundaries properly implemented

## Incident Response

### If Security Issue Discovered:
1. **Immediate**: Document the issue with error reference ID
2. **Assess Impact**: Determine scope and potential data exposure
3. **Implement Fix**: Apply security patch
4. **Test Thoroughly**: Verify fix doesn't break functionality
5. **Update Documentation**: Reflect changes in this document

## Security Resources

### Recommended Reading:
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [React Security Best Practices](https://snyk.io/blog/10-react-security-best-practices/)
- [Supabase Security Guide](https://supabase.com/docs/guides/auth/overview)

### Tools for Security Testing:
- Browser Developer Tools (Security tab)
- Lighthouse Security Audit
- OWASP ZAP (for security scanning)

---

**Last Updated**: 2024-06-02  
**Next Review**: Required before production deployment
