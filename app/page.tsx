import SIPCalculator from "@/components/sip-calculator"

export default function Home() {
  return (
    <main className="min-h-screen bg-white dark:bg-gray-950 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <SIPCalculator />
      </div>
    </main>
  )
}
