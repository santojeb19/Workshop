import { Star } from 'lucide-react';
import { REVIEWS, GARAGE_CONFIG } from '../data/garageData';

export default function ReviewsSection() {
  return (
    <section id="reviews" className="bg-white py-16 sm:py-24 border-t border-neutral-200/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#141518] tracking-tight mb-3">
              What Customers Say
            </h2>
            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
              Feedback from car and bike owners across {GARAGE_CONFIG.city}.
            </p>
          </div>
          <p className="text-sm text-neutral-500 whitespace-nowrap">
            {GARAGE_CONFIG.vehiclesServiced} vehicles serviced since {GARAGE_CONFIG.establishedYear}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {REVIEWS.map((review) => (
            <article
              key={review.id}
              className="rounded-2xl bg-[#F7F7F5] border border-neutral-200/80 p-6 sm:p-7 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300"
            >
              <div>
                {/* Accessible star rating */}
                <div className="flex items-center gap-1 mb-4">
                  <span className="sr-only">
                    Rated {review.rating} out of 5 stars
                  </span>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      aria-hidden="true"
                      className={`w-4 h-4 ${
                        i < review.rating
                          ? 'fill-[#F05A1A] text-[#F05A1A]'
                          : 'text-neutral-300'
                      }`}
                    />
                  ))}
                  <span className="ml-2 text-xs text-neutral-500">
                    {review.date}
                  </span>
                </div>

                <blockquote className="text-base text-[#141518] leading-relaxed mb-6">
                  “{review.quote}”
                </blockquote>
              </div>

              <footer className="pt-4 border-t border-neutral-200">
                <p className="font-display font-bold text-[#141518]">
                  {review.name}
                </p>
                <p className="text-sm text-neutral-600">
                  {review.vehicle}
                  <span aria-hidden="true" className="mx-1.5 text-neutral-400">
                    ·
                  </span>
                  {review.service}
                </p>
                <p className="text-xs text-neutral-500 mt-0.5">{review.area}</p>
              </footer>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
