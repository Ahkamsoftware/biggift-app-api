import sys
import os

sys.path.append(os.getcwd())

from app.core.db import Base
import app.orders.models
import app.themes.models

registry = Base.registry._class_registry
print(f"Registry keys: {list(registry.keys())}")

order_class = registry.get("Order")
if order_class:
    print(f"Order class found: {order_class}")
    print(f"Order class file: {sys.modules[order_class.__module__].__file__}")
    print(f"Order class dict keys: {list(order_class.__dict__.keys())}")
    if "kits" in order_class.__dict__:
        print("SUCCESS: 'kits' in Order.__dict__")
    else:
        print("FAILURE: 'kits' NOT in Order.__dict__")
else:
    print("FAILURE: Order class NOT found in registry")

kit_class = registry.get("Kit")
if kit_class:
    print(f"Kit class found: {kit_class}")
    print(
        f"Kit order relationship: {kit_class.order.property if hasattr(kit_class, 'order') else 'No order property'}"
    )
else:
    print("FAILURE: Kit class NOT found in registry")

from sqlalchemy import inspect

try:
    print("Attempting to initialize mappers...")
    from sqlalchemy.orm import configure_mappers

    configure_mappers()
    print("SUCCESS: Mappers initialized successfully.")
except Exception as e:
    print(f"ERROR during mapper initialization: {e}")
    # import traceback
    # traceback.print_exc()
