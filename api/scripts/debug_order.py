try:
    print("Importing Order...")
    from app.orders.models import Order
    import sys

    print(f"Is 'kits' in Order.__dict__? {'kits' in Order.__dict__}")
    print(f"Is 'kits' in dir(Order)? {'kits' in dir(Order)}")

    # Try to find where Order is defined
    import inspect as py_inspect

    print(f"Order file: {py_inspect.getfile(Order)}")

    print("Importing Kit...")
    from app.themes.models import Kit
    from sqlalchemy import inspect as sa_inspect

    mapper = sa_inspect(Order)
    print(f"Order properties: {list(mapper.attrs.keys())}")
except Exception as e:
    print(f"ERROR: {e}")
    # import traceback
    # traceback.print_exc()
