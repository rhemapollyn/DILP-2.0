import { useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Eye, EyeOff, Upload, X } from "lucide-react";

import { AuthShell } from "../../components/auth/AuthShell";
import { Button } from "../../components/common";
import { AnimatedAvatar, avatarVariantFor } from "../../components/common/AnimatedAvatar";
import { readProfileImage } from "../../lib/imageUpload";
import { DEMO_EMAIL, useAuth } from "../../state/auth";
import type { Gender } from "../../state/auth";
import { tracks } from "../../data/landing";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Values {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirm: string;
  gender: Gender | "";
  photo: string;
}

const emptyValues: Values = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  confirm: "",
  gender: "",
  photo: "",
};

function strengthOf(password: string): { score: number; label: string } {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  const label = ["Too short", "Weak", "Fair", "Good", "Strong", "Very strong"][Math.min(score, 5)];
  return { score, label };
}

export default function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { startSignup } = useAuth();
  const [values, setValues] = useState<Values>(emptyValues);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const presetTrack = searchParams.get("track");
  const trackParam = tracks.some((track) => track.id === presetTrack) ? presetTrack : "";
  const strength = strengthOf(values.password);

  const update = (field: keyof Values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handlePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError("");
    const result = await readProfileImage(file);
    if (result.error) {
      setPhotoError(result.error);
      return;
    }
    update("photo", result.dataUrl ?? "");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: Partial<Record<keyof Values, string>> = {};

    if (values.firstName.trim().length < 2) next.firstName = "Enter your first name.";
    if (values.lastName.trim().length < 2) next.lastName = "Enter your last name.";
    if (!emailPattern.test(values.email.trim())) next.email = "Enter a valid email address.";
    else if (values.email.trim().toLowerCase() === DEMO_EMAIL)
      next.email = "That email belongs to the demonstration account. Sign in with it instead.";
    if (values.password.length < 8) next.password = "Use at least 8 characters.";
    if (values.confirm !== values.password) next.confirm = "The passwords do not match.";
    if (!values.gender) next.gender = "Select an option for your default avatar.";

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    startSignup({
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      password: values.password,
      gender: values.gender as Gender,
      photo: values.photo || undefined,
    });

    navigate(trackParam ? `/choose-track?track=${trackParam}` : "/choose-track");
  };

  return (
    <AuthShell>
      <p className="eyebrow">Step 1 of 2 · Apply</p>
      <h1>Create your learner account</h1>
      <p className="auth-card__lede">
        Next you will pick one of five tracks. Every track is fully sponsored.
      </p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-form__row">
          <div className="field">
            <label htmlFor="signup-first">First name</label>
            <input
              id="signup-first"
              name="firstName"
              autoComplete="given-name"
              value={values.firstName}
              onChange={(event) => update("firstName", event.target.value)}
              aria-invalid={Boolean(errors.firstName)}
              placeholder="Ada"
            />
            {errors.firstName && <span className="field__error">{errors.firstName}</span>}
          </div>

          <div className="field">
            <label htmlFor="signup-last">Last name</label>
            <input
              id="signup-last"
              name="lastName"
              autoComplete="family-name"
              value={values.lastName}
              onChange={(event) => update("lastName", event.target.value)}
              aria-invalid={Boolean(errors.lastName)}
              placeholder="Okafor"
            />
            {errors.lastName && <span className="field__error">{errors.lastName}</span>}
          </div>
        </div>

        <div className="field">
          <label htmlFor="signup-email">Email address</label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => update("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            placeholder="you@example.com"
          />
          {errors.email && <span className="field__error">{errors.email}</span>}
        </div>

        <div className="field">
          <label htmlFor="signup-password">Password</label>
          <div className="field__secret">
            <input
              id="signup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={values.password}
              onChange={(event) => update("password", event.target.value)}
              aria-invalid={Boolean(errors.password)}
              placeholder="At least 8 characters"
            />
            <button
              type="button"
              className="field__reveal"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {values.password && (
            <div className={`pw-strength pw-strength--${strength.score}`}>
              <span aria-hidden="true">
                {[1, 2, 3, 4, 5].map((step) => (
                  <i key={step} className={strength.score >= step ? "is-on" : ""} />
                ))}
              </span>
              <em>{strength.label}</em>
            </div>
          )}
          {errors.password && <span className="field__error">{errors.password}</span>}
        </div>

        <div className="field">
          <label htmlFor="signup-confirm">Confirm password</label>
          <input
            id="signup-confirm"
            name="confirm"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={values.confirm}
            onChange={(event) => update("confirm", event.target.value)}
            aria-invalid={Boolean(errors.confirm)}
            placeholder="Repeat your password"
          />
          {errors.confirm && <span className="field__error">{errors.confirm}</span>}
        </div>

        <fieldset className="auth__gender">
          <legend>Profile avatar</legend>
          <div className="auth__gender-options">
            {(["female", "male"] as Gender[]).map((gender) => {
              const active = values.gender === gender;
              return (
                <label
                  key={gender}
                  className={active ? "auth__gender-card is-active" : "auth__gender-card"}
                >
                  <input
                    type="radio"
                    name="gender"
                    value={gender}
                    checked={active}
                    onChange={() => update("gender", gender)}
                  />
                  <AnimatedAvatar variant={avatarVariantFor(gender)} size="md" mood="happy" />
                  <span>{gender === "female" ? "Female" : "Male"}</span>
                  {active && <CheckCircle2 size={16} className="auth__gender-check" />}
                </label>
              );
            })}
          </div>
          {errors.gender && <span className="field__error">{errors.gender}</span>}
        </fieldset>

        <div className="photo-field">
          {values.photo ? (
            <img className="photo-field__preview" src={values.photo} alt="Your profile preview" />
          ) : (
            <AnimatedAvatar
              variant={avatarVariantFor((values.gender as Gender) || "female")}
              size="lg"
              mood="happy"
            />
          )}
          <div className="photo-field__copy">
            <strong>Profile photo (optional)</strong>
            <span>
              JPG, PNG or WEBP, up to 2 MB. Without a photo we use your avatar, then your initials.
            </span>
            <div className="photo-field__actions">
              <button
                type="button"
                className="photo-field__btn"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={12} /> {values.photo ? "Replace photo" : "Upload photo"}
              </button>
              {values.photo && (
                <button
                  type="button"
                  className="photo-field__btn photo-field__btn--danger"
                  onClick={() => {
                    update("photo", "");
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                >
                  <X size={12} /> Remove
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              hidden
              onChange={handlePhoto}
            />
            {photoError && <span className="photo-field__error">{photoError}</span>}
          </div>
        </div>

        <Button type="submit" variant="gold" block className="auth__submit" iconRight={<ArrowRight size={16} />}>
          Continue to track selection
        </Button>
      </form>

      <p className="auth__swap">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
