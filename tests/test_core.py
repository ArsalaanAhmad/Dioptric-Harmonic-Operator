import numpy as np
import pytest

from dho import DioptricOperator


def _axis_close_mod_180(lhs: float, rhs: float, atol: float = 1e-10) -> bool:
    return np.isclose(((lhs - rhs) % 180.0), 0.0, atol=atol) or np.isclose(
        ((rhs - lhs) % 180.0),
        0.0,
        atol=atol,
    )


def test_no_cylinder_maps_to_constant_and_inverse_axis_zero() -> None:
    operator = DioptricOperator.from_sph_cyl_axis(-2.0, 0.0, 45.0)

    np.testing.assert_allclose(operator.coefficients(), [-2.0, 0.0, 0.0], atol=1e-12)
    sph, cyl, axis = operator.to_sph_cyl_axis()
    np.testing.assert_allclose([sph, cyl, axis], [-2.0, 0.0, 0.0], atol=1e-12)


def test_axis_zero_coefficients_and_extrema() -> None:
    sph = -2.0
    cyl = -1.0
    operator = DioptricOperator.from_sph_cyl_axis(sph, cyl, 0.0)

    np.testing.assert_allclose(operator.coefficients(), [-2.5, 0.5, 0.0], atol=1e-12)
    assert operator.evaluate(0.0, degrees=True) == pytest.approx(sph)
    assert operator.evaluate(90.0, degrees=True) == pytest.approx(sph + cyl)


def test_axis_ninety_round_trip() -> None:
    sph_in, cyl_in, axis_in = -2.0, -1.0, 90.0
    operator = DioptricOperator.from_sph_cyl_axis(sph_in, cyl_in, axis_in)
    sph_out, cyl_out, axis_out = operator.to_sph_cyl_axis()

    assert sph_out == pytest.approx(sph_in, abs=1e-10)
    assert cyl_out == pytest.approx(cyl_in, abs=1e-10)
    assert _axis_close_mod_180(axis_out, axis_in)


def test_pure_cylinder_spherical_equivalent_and_round_trip() -> None:
    sph_in, cyl_in, axis_in = 0.0, -2.0, 45.0
    operator = DioptricOperator.from_sph_cyl_axis(sph_in, cyl_in, axis_in)

    assert operator.M == pytest.approx(-1.0, abs=1e-12)
    sph_out, cyl_out, axis_out = operator.to_sph_cyl_axis()
    assert sph_out == pytest.approx(sph_in, abs=1e-10)
    assert cyl_out == pytest.approx(cyl_in, abs=1e-10)
    assert _axis_close_mod_180(axis_out, axis_in)


def test_rotation_consistency() -> None:
    operator = DioptricOperator.from_sph_cyl_axis(-1.5, -0.75, 20.0)
    delta = np.deg2rad(17.0)
    rotated = operator.rotate(delta)
    theta = np.linspace(-1.2, 1.2, 41)

    np.testing.assert_allclose(
        rotated.evaluate(theta),
        operator.evaluate(theta - delta),
        atol=1e-12,
    )


def test_addition_is_coefficient_wise() -> None:
    left = DioptricOperator(M=-2.5, a=0.5, b=0.0)
    right = DioptricOperator(M=0.75, a=-0.25, b=0.125)
    total = left + right

    np.testing.assert_allclose(total.coefficients(), [-1.75, 0.25, 0.125], atol=1e-12)


def test_round_trip_robustness_over_examples() -> None:
    examples = [
        (-2.0, 0.0, 45.0),
        (-2.0, -1.0, 0.0),
        (-2.0, -1.0, 90.0),
        (0.0, -2.0, 45.0),
        (1.25, -0.5, -30.0),
        (3.0, -4.0, 275.0),
    ]

    for sph_in, cyl_in, axis_in in examples:
        operator = DioptricOperator.from_sph_cyl_axis(sph_in, cyl_in, axis_in)
        sph_out, cyl_out, axis_out = operator.to_sph_cyl_axis()
        axis_norm = axis_in % 180.0

        assert sph_out == pytest.approx(sph_in, abs=1e-9)
        assert cyl_out == pytest.approx(cyl_in, abs=1e-9)
        if np.isclose(cyl_in, 0.0):
            assert axis_out == pytest.approx(0.0, abs=1e-12)
        else:
            assert _axis_close_mod_180(axis_out, axis_norm)
