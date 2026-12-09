const STAR_COUNT = 5;

function getRating(value) {
  const rating = Number(value);
  return Number.isFinite(rating) ? Math.min(STAR_COUNT, Math.max(0, rating)) : 0;
}

export function Stars({ value = 0 }) {
  const rating = getRating(value);
  const filledStars = Math.round(rating);

  return (
    <span
      className="stars"
      role="img"
      aria-label={`Đánh giá ${rating.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} trên 5 sao`}
    >
      {Array.from({ length: STAR_COUNT }, (_, index) => (
        <span
          key={index}
          className={index < filledStars ? "is-filled" : undefined}
          aria-hidden="true"
        >
          ★
        </span>
      ))}
    </span>
  );
}

export function StarInput({ value = 0, onChange, disabled = false }) {
  const rating = getRating(value);

  return (
    <div className="star-input" role="group" aria-label="Chọn số sao đánh giá">
      {Array.from({ length: STAR_COUNT }, (_, index) => {
        const star = index + 1;
        return (
          <button
            key={star}
            type="button"
            className={star <= rating ? "is-filled" : undefined}
            aria-label={`${star} sao`}
            aria-pressed={star === rating}
            disabled={disabled}
            onClick={() => onChange(star)}
          >
            ★
          </button>
        );
      })}
    </div>
  );
}
