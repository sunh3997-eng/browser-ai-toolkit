const plans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    features: [
      'Background removal',
      'Image denoising',
      'Single image processing',
      'Standard models',
      'Watermark-free exports',
    ],
    cta: 'Get Started',
    featured: false,
  },
  {
    name: 'Pro',
    price: '$9.99',
    period: '/month',
    features: [
      'Everything in Free',
      'Batch processing (up to 100)',
      'Premium HD models',
      'Priority WebGPU processing',
      'No watermarks ever',
      'Early access to new tools',
    ],
    cta: 'Upgrade to Pro',
    featured: true,
  },
]

export default function PricingCard() {
  return (
    <section className="py-20 px-4 bg-gray-50" id="pricing">
      <h2 className="text-3xl font-bold text-center mb-4">Simple Pricing</h2>
      <p className="text-center text-gray-500 mb-12">
        Start free. Upgrade when you need batch processing &amp; premium models.
      </p>
      <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8">
        {plans.map(p => (
          <div
            key={p.name}
            className={`rounded-2xl p-8 ${
              p.featured
                ? 'bg-brand-700 text-white shadow-xl shadow-brand-700/20 ring-2 ring-brand-500'
                : 'bg-white border border-gray-200 shadow'
            }`}
          >
            <h3 className="text-xl font-bold">{p.name}</h3>
            <div className="mt-4">
              <span className="text-4xl font-extrabold">{p.price}</span>
              <span className={`text-sm ${p.featured ? 'text-brand-100' : 'text-gray-400'}`}> {p.period}</span>
            </div>
            <ul className="mt-6 space-y-3">
              {p.features.map(f => (
                <li key={f} className="flex items-start gap-2 text-sm">
                  <span>{p.featured ? '✅' : '✓'}</span> {f}
                </li>
              ))}
            </ul>
            <button
              className={`mt-8 w-full py-3 rounded-xl font-semibold transition ${
                p.featured
                  ? 'bg-white text-brand-700 hover:bg-brand-50'
                  : 'bg-brand-600 text-white hover:bg-brand-700'
              }`}
            >
              {p.cta}
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
