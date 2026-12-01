"""
Currency formatting utilities.
"""

from decimal import Decimal
import locale

def format_currency(amount: Decimal | float | int, currency: str = "INR") -> str:
    """
    Format a numeric amount as a currency string.
    Default follows Indian numbering system for INR.
    """
    # Ensure amount is a Decimal for quantize operation
    if not isinstance(amount, Decimal):
        amount = Decimal(str(amount))

    if currency == "INR":
        # Indian numbering system: 70,000.00, 2,10,000.00
        # Custom logic for Indian formatting since locale might not be set
        s, *d = str(amount.quantize(Decimal("0.01"))).split(".")
        r = ""
        if len(s) > 3:
            r = "," + s[-3:]
            s = s[:-3]
            while len(s) > 2:
                r = "," + s[-2:] + r
                s = s[:-2]
            r = s + r
        else:
            r = s
        return f"₹{r}.{d[0] if d else '00'}"
    
    return f"{currency} {amount:,.2f}"
