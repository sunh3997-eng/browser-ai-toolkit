import Hero from '../components/Hero'
import PricingCard from '../components/PricingCard'

const features = [
  {
    icon: '🔒',
    title: 'Total Privacy',
    desc: 'Your images are processed entirely in your browser. Nothing is uploaded to any server, ever.',
  },
  {
    icon: '⚡',
    title: 'GPU Accelerated',
    desc: 'Uses WebGPU when available for near-native speed. Falls back to WebAssembly for broad compatibility.',
  },
  {
    icon: '🆓',
    title: 'Free Forever',
    desc: 'Core tools are free with no limits. Pro unlocks batch processing and premium models.',
  },
  {
    icon: '🧠',
    title: 'Real AI Models',
    desc: 'Runs production ONNX models (U2-Net, RMBG) — the same tech behind paid cloud services.',
  },
]

export default function Home() {
  return (
    <>
      <Hero />

      {/* Features */}
      <section className="py-20 px-4">
        <h2 className="text-3xl font-bold text-center mb-12">Why Browser AI Toolkit?</h2>
        <div className="max-w-5xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map(f => (
            <div key={f.title} className="text-center">
              <div className="text-4xl mb-4">{f.icon}</div>
              <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
              <p className="text-gray-500 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <PricingCard />
    </>
  )
}
