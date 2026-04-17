import numpy as np

from dho import DioptricOperator


def main() -> None:
    operator = DioptricOperator.from_sph_cyl_axis(-2.00, -1.50, 30.0)

    print("Coefficients (M, a, b):", operator.coefficients())
    print("Reconstructed (SPH, CYL, AXIS):", operator.to_sph_cyl_axis())

    theta_deg = np.linspace(0.0, 180.0, 7)
    values = operator.evaluate(theta_deg, degrees=True)
    print("Theta (deg):", theta_deg)
    print("P(theta):", values)

    rotated = operator.rotate(15.0, degrees=True)
    print("Rotated by +15 deg -> (SPH, CYL, AXIS):", rotated.to_sph_cyl_axis())


if __name__ == "__main__":
    main()
