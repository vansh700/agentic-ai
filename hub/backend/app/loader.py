"""Safe package loader that mounts both existing agent packages without sys.modules['app'] collisions."""
from __future__ import annotations

import importlib
import importlib.util
import sys
from pathlib import Path
from types import ModuleType

from .config import ROOT_DIR

EXPENSE_APP_DIR = ROOT_DIR / "Agentic_AI_Project-main" / "app"
VERIDIAN_APP_DIR = ROOT_DIR / "Agentic_AI_Second_Project-main" / "backend" / "app"


def _register_package(alias: str, package_dir: Path) -> ModuleType:
    """Register an existing package directory under a unique top-level module name."""
    if alias in sys.modules:
        return sys.modules[alias]

    init_file = package_dir / "__init__.py"
    if not init_file.is_file():
        raise FileNotFoundError(f"Expected package __init__.py at {init_file}")

    spec = importlib.util.spec_from_file_location(
        alias,
        str(init_file),
        submodule_search_locations=[str(package_dir)],
    )
    if spec is None or spec.loader is None:
        raise ImportError(f"Could not create import spec for {alias} at {package_dir}")

    module = importlib.util.module_from_spec(spec)
    sys.modules[alias] = module
    spec.loader.exec_module(module)
    return module


def load_agents() -> tuple[ModuleType, ModuleType]:
    """Load both independent agent packages and return (expense_agent, veridian_agent)."""
    expense_pkg = _register_package("expense_agent", EXPENSE_APP_DIR)
    veridian_pkg = _register_package("veridian_agent", VERIDIAN_APP_DIR)
    return expense_pkg, veridian_pkg


def import_expense(submodule: str) -> ModuleType:
    load_agents()
    return importlib.import_module(f"expense_agent.{submodule}")


def import_veridian(submodule: str) -> ModuleType:
    load_agents()
    return importlib.import_module(f"veridian_agent.{submodule}")
