"""Core primitives for the Dioptric Harmonic Operator project."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np


@dataclass(frozen=True)
class DioptricOperator:
    """Dioptric harmonic operator P(theta) = M + a*cos(2*theta) + b*sin(2*theta)."""

    M: float
    a: float
    b: float

    @classmethod
    def from_sph_cyl_axis(cls, sph: float, cyl: float, axis_deg: float) -> "DioptricOperator":
        """Build from sphere/cylinder/axis (input axis in degrees)."""
        axis = np.deg2rad(float(axis_deg) % 180.0)
        sph_f = float(sph)
        cyl_f = float(cyl)
        M = sph_f + cyl_f / 2.0
        a = -(cyl_f / 2.0) * np.cos(2.0 * axis)
        b = -(cyl_f / 2.0) * np.sin(2.0 * axis)
        return cls(M=float(M), a=float(a), b=float(b))

    def to_sph_cyl_axis(self) -> tuple[float, float, float]:
        """Convert to minus-cylinder sphere/cylinder/axis with axis in [0, 180)."""
        amp = float(np.hypot(self.a, self.b))
        cyl = -2.0 * amp
        if np.isclose(amp, 0.0):
            axis_deg = 0.0
        else:
            axis_deg = float(np.rad2deg(0.5 * np.arctan2(self.b, self.a)) % 180.0)
        sph = float(self.M - cyl / 2.0)
        return sph, float(cyl), axis_deg

    def evaluate(self, theta: float | np.ndarray, degrees: bool = False) -> float | np.ndarray:
        """Evaluate P(theta) for scalar or array theta."""
        angle = np.asarray(theta, dtype=float)
        if degrees:
            angle = np.deg2rad(angle)
        values = self.M + self.a * np.cos(2.0 * angle) + self.b * np.sin(2.0 * angle)
        if values.ndim == 0:
            return float(values)
        return values

    def coefficients(self) -> np.ndarray:
        """Return coefficient vector [M, a, b]."""
        return np.array([self.M, self.a, self.b], dtype=float)

    def rotate(self, delta_theta: float, degrees: bool = False) -> "DioptricOperator":
        """Rotate operator so P_rot(theta) = P(theta - delta_theta)."""
        delta = np.deg2rad(float(delta_theta)) if degrees else float(delta_theta)
        c = float(np.cos(2.0 * delta))
        s = float(np.sin(2.0 * delta))
        a_rot = self.a * c - self.b * s
        b_rot = self.a * s + self.b * c
        return DioptricOperator(M=self.M, a=float(a_rot), b=float(b_rot))

    def __add__(self, other: object) -> "DioptricOperator":
        """Add two operators coefficient-wise."""
        if not isinstance(other, DioptricOperator):
            return NotImplemented
        return DioptricOperator(M=self.M + other.M, a=self.a + other.a, b=self.b + other.b)
