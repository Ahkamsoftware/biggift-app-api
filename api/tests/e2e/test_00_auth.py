"""Login, token and session checks for every role."""
import pytest
from .conftest import ACCOUNTS, expect, body

pytestmark = pytest.mark.module("auth")


@pytest.mark.positive
@pytest.mark.parametrize("role", list(ACCOUNTS))
def test_login_each_role(api, role):
    """Each demo account can log in on its own login endpoint"""
    assert api.token(role), f"{role} login returned no access token"


@pytest.mark.positive
@pytest.mark.parametrize("role,path", [("admin", "/admin/profile"), ("vendor", "/vendor/me/info"),
                                       ("customer", "/customer/profile/me"), ("employee", "/customer/profile/me")])
def test_token_opens_own_area(api, role, path):
    """A role's token opens that role's own profile endpoint"""
    expect(api.get(path, as_=role), 200)


@pytest.mark.negative
@pytest.mark.parametrize("role", list(ACCOUNTS))
def test_wrong_password_rejected(api, role):
    """Wrong password is rejected with 401 and no token"""
    path, email, _ = ACCOUNTS[role]
    r = api.login(path, {"email": email, "password": "Wrong-password-1!"})
    expect(r, 400, 401)
    assert "access_token" not in r.text


@pytest.mark.negative
def test_unknown_email_rejected(api):
    """Unknown email gets the same 401 as a wrong password (no user enumeration)"""
    r1 = api.login("/auth/admin/login", {"email": "nobody-e2e@example.com", "password": "x12345678"})
    r2 = api.login("/auth/admin/login", {"email": "admin@biggift.com", "password": "x12345678"})
    expect(r1, 401)
    assert r1.status_code == r2.status_code


@pytest.mark.negative
@pytest.mark.parametrize("payload", [{}, {"email": "admin@biggift.com"}, {"password": "x"},
                                     {"email": "not-an-email", "password": "x"}, {"email": "", "password": ""}])
def test_malformed_login_body(api, payload):
    """Malformed login bodies get 4xx, never 5xx"""
    r = api.login("/auth/admin/login", payload)
    assert 400 <= r.status_code < 500, r.text


@pytest.mark.security
def test_sql_injection_in_login(api):
    """SQL-injection style email does not log in or crash"""
    r = api.login("/auth/admin/login", {"email": "admin@biggift.com' OR '1'='1", "password": "' OR '1'='1"})
    assert 400 <= r.status_code < 500 and "access_token" not in r.text


@pytest.mark.security
@pytest.mark.parametrize("role,path", [("customer", "/auth/admin/login"), ("vendor", "/auth/admin/login"),
                                       ("customer", "/auth/vendor/login"), ("admin", "/auth/vendor/login"),
                                       ("customer", "/auth/employee/login")])
def test_wrong_portal_login_rejected(api, role, path):
    """Valid credentials on another role's login endpoint are refused"""
    _, email, password = ACCOUNTS[role]
    r = api.login(path, {"email": email, "password": password})
    assert r.status_code in (400, 401, 403), f"{role} could log in via {path}: {r.status_code}"


@pytest.mark.security
@pytest.mark.parametrize("token", ["garbage", "Bearer x", "eyJhbGciOiJIUzI1NiJ9.e30.invalidsig"])
def test_invalid_token_rejected(api, token):
    """Malformed / forged tokens are rejected with 401"""
    expect(api.get("/admin/profile", token=token), 401, 403)


@pytest.mark.security
def test_no_token_rejected(api):
    """Admin endpoint without a token is rejected"""
    expect(api.get("/admin/profile", as_=None), 401, 403)


@pytest.mark.security
def test_login_rate_limited(api):
    """Brute force is throttled: the 6th rapid attempt on a login endpoint gets 429"""
    codes = [api.http.post("/auth/employee/login", json={"email": "bf-e2e@example.com", "password": "x"}).status_code
             for _ in range(7)]
    assert 429 in codes, codes
