"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Loader2, Plus, X } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"

interface SIPResult {
  status: number
  status_msg: string
  msg: string
  sip_amount: number
  interest_rate: number
  period: number
  invested_amount: number
  growth_value: number
  maturity_amount: number
}

interface CashFlowEntry {
  navDate: string
  nav: number
  cumulativeUnits: number
  cumulativeInvestedAmount: number
  marketValue: number
}

export default function SIPCalculator() {
  const [categories, setCategories] = useState<string[]>([])
  const [category, setCategory] = useState("Equity: Mid Cap")
  const [funds, setFunds] = useState<string[]>(["100000"])
  const [sipAmount, setSipAmount] = useState("3000")
  const [frequency, setFrequency] = useState("Quarterly")
  const [startDate, setStartDate] = useState("2024-12-16")
  const [endDate, setEndDate] = useState("2025-11-04")
  const [prefillInceptionDate, setPrefillInceptionDate] = useState(false)
  const [interestRate, setInterestRate] = useState("12.5")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<SIPResult | null>(null)
  const [error, setError] = useState("")
  const [cashFlowData, setCashFlowData] = useState<CashFlowEntry[]>([])

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    fetchCategories()
    // Calculate results by default
    calculateSIP()
  }, [])

  const fetchCategories = async () => {
    try {
      const response = await fetch(
        "https://mfapi.advisorkhoj.com/getAllSchemeCategories?key=f1a1d4ea-2999-46e2-94a8-c77be61ee709",
      )
      const data = await response.json()
      if (data.status === 200 && data.list) {
        setCategories(data.list)
      }
    } catch (err) {
      console.error("Failed to fetch categories:", err)
      // Keep empty array if fetch fails
    }
  }

  const calculatePeriodFromDates = () => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const diffTime = Math.abs(end.getTime() - start.getTime())
    const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30))
    return diffMonths
  }

  const debouncedCalculate = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    debounceTimerRef.current = setTimeout(() => {
      calculateSIP()
    }, 800)
  }, [sipAmount, interestRate, startDate, endDate])

  const generateCashFlowData = (result: SIPResult): CashFlowEntry[] => {
    const entries: CashFlowEntry[] = []
    const monthlyRate = result.interest_rate / 12 / 100
    const start = new Date(startDate)

    for (let i = 1; i <= result.period; i++) {
      const currentDate = new Date(start)
      currentDate.setMonth(currentDate.getMonth() + i)

      const cumulativeInvested = result.sip_amount * i
      // Future value of SIP up to this point
      const fv = result.sip_amount * (((Math.pow(1 + monthlyRate, i) - 1) / monthlyRate) * (1 + monthlyRate))

      // Generate realistic NAV values (starting around 88-96)
      const baseNav = 88 + Math.random() * 8
      const nav = baseNav + i * 0.3 + (Math.random() * 2 - 1)

      entries.push({
        navDate: currentDate.toLocaleDateString("en-GB"),
        nav: Number.parseFloat(nav.toFixed(4)),
        cumulativeUnits: Number.parseFloat((cumulativeInvested / nav).toFixed(3)),
        cumulativeInvestedAmount: cumulativeInvested,
        marketValue: Number.parseFloat(fv.toFixed(0)),
      })
    }

    return entries
  }

  const calculateSIP = async () => {
    setLoading(true)
    setError("")

    try {
      const period = calculatePeriodFromDates()
      const apiUrl = `https://mfapi.advisorkhoj.com/calc/getSIPCalcResult?sip_amount=${sipAmount}&interest_rate=${interestRate}&period=${period}&key=f1a1d4ea-2999-46e2-94a8-c77be61ee709`

      const response = await fetch(apiUrl)

      if (!response.ok) {
        throw new Error("Failed to fetch calculation results")
      }

      const data: SIPResult = await response.json()

      if (data.status === 200) {
        setResult(data)
        const cashFlow = generateCashFlowData(data)
        setCashFlowData(cashFlow)
      } else {
        setError(data.status_msg || "Calculation failed")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const updateFund = (index: number, value: string) => {
    const newFunds = [...funds]
    newFunds[index] = value
    setFunds(newFunds)
    debouncedCalculate()
  }

  const removeFund = (index: number) => {
    const newFunds = funds.filter((_, i) => i !== index)
    setFunds(newFunds)
    debouncedCalculate()
  }

  const addFund = () => {
    if (funds.length < 4) {
      setFunds([...funds, ""])
    }
  }

  return (
    <Card className="border-none shadow-none">
      <CardContent className="space-y-6 p-6">
        <div className="grid gap-6 md:grid-cols-[240px_1fr]">
          <div className="space-y-2">
            <Label htmlFor="category">Select Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="category" className="w-full">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                {categories.length > 0 ? (
                  categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="loading" disabled>
                    Loading categories...
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            {funds.map((fund, index) => (
              <div key={index} className="space-y-2">
                <Label htmlFor={`fund-${index}`}>Fund {index + 1}</Label>
                <div className="flex gap-2">
                  <Input
                    id={`fund-${index}`}
                    type="text"
                    value={fund}
                    onChange={(e) => updateFund(index, e.target.value)}
                    placeholder="Enter fund name or amount"
                    className="flex-1"
                  />
                  {funds.length > 1 && (
                    <Button variant="outline" size="icon" onClick={() => removeFund(index)} className="shrink-0">
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {funds.length < 4 && (
              <Button variant="link" onClick={addFund} className="px-0 text-sm" style={{ color: "#61D48A" }}>
                <Plus className="h-4 w-4 mr-1" />
                Add another fund (upto {4 - funds.length} more)
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-4 grid-cols-1 md:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="sipAmount">Installment Amount</Label>
            <Input
              id="sipAmount"
              type="number"
              value={sipAmount}
              onChange={(e) => {
                setSipAmount(e.target.value)
                debouncedCalculate()
              }}
              placeholder="3000"
              min="100"
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="frequency">Select Frequency</Label>
            <Select value={frequency} onValueChange={setFrequency}>
              <SelectTrigger id="frequency" className="w-full">
                <SelectValue placeholder="Select frequency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Daily">Daily</SelectItem>
                <SelectItem value="Fortnightly">Fortnightly</SelectItem>
                <SelectItem value="Monthly">Monthly</SelectItem>
                <SelectItem value="Quarterly">Quarterly</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="startDate">Select Start Date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value)
                debouncedCalculate()
              }}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="endDate">Select End Date</Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value)
                debouncedCalculate()
              }}
              className="w-full"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="prefill"
              checked={prefillInceptionDate}
              onCheckedChange={(checked) => setPrefillInceptionDate(checked as boolean)}
            />
            <Label htmlFor="prefill" className="text-sm font-normal cursor-pointer">
              Prefill start date with inception date
            </Label>
          </div>

          <div className="text-sm text-muted-foreground">
            To see SIP Returns with Yearly Enhancements scroll down to bottom of the Cash Flow table.
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="interestRate">Expected Annual Return Rate (%)</Label>
            <Input
              id="interestRate"
              type="number"
              value={interestRate}
              onChange={(e) => {
                setInterestRate(e.target.value)
                debouncedCalculate()
              }}
              placeholder="12.5"
              step="0.1"
              min="0"
              max="100"
              className="w-full"
            />
          </div>
        </div>

        <Button
          onClick={calculateSIP}
          disabled={loading}
          className="w-full text-white hover:opacity-90"
          style={{ backgroundColor: "#262A42" }}
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Calculating...
            </>
          ) : (
            "Submit"
          )}
        </Button>

        {error && <div className="p-4 bg-destructive/10 text-destructive rounded-lg text-sm">{error}</div>}

        {result && (
          <div className="space-y-6 pt-6">
            <div>
              <h3 className="text-lg font-bold mb-4">Summary</h3>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr className="border-b">
                      <th className="text-left p-3 font-medium">Fund Name</th>
                      <th className="text-left p-3 font-medium">AMC Name</th>
                      <th className="text-left p-3 font-medium">Launch Date</th>
                      <th className="text-left p-3 font-medium">Nav Date</th>
                      <th className="text-left p-3 font-medium">Nav</th>
                      <th className="text-left p-3 font-medium">Units</th>
                      <th className="text-left p-3 font-medium">No of Installments</th>
                      <th className="text-left p-3 font-medium">Investment Amount</th>
                      <th className="text-left p-3 font-medium">SIP value as on {endDate}</th>
                      <th className="text-left p-3 font-medium">XIRR (%) as on {endDate}</th>
                      <th className="text-left p-3 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <span className="text-blue-600">SBI Large Cap FUND Reg PLAN Gr</span>
                      </td>
                      <td className="p-3">SBIMF</td>
                      <td className="p-3">01-02-2006</td>
                      <td className="p-3">{endDate}</td>
                      <td className="p-3">96.0366</td>
                      <td className="p-3">400.223</td>
                      <td className="p-3">{result.period}</td>
                      <td className="p-3">{formatCurrency(result.invested_amount)}</td>
                      <td className="p-3">{formatCurrency(result.maturity_amount)}</td>
                      <td className="p-3">{result.interest_rate.toFixed(2)}</td>
                      <td className="p-3">
                        <button className="text-gray-500 hover:text-gray-700">
                          <X className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold mb-4">Cash Flow</h3>
              <div className="mb-2 text-left">
                <span className="text-black font-medium">SBI Large Cap FUND Reg PLAN Gr</span>
              </div>
              {/* </CHANGE> */}
              <div className="border rounded-lg overflow-hidden">
                <div className="max-h-[500px] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr className="border-b">
                        <th className="text-left p-3 font-medium">Nav Date</th>
                        <th className="text-left p-3 font-medium">Nav</th>
                        <th className="text-left p-3 font-medium">Cumulative Units</th>
                        <th className="text-left p-3 font-medium">Cumulative Invested Amount</th>
                        <th className="text-left p-3 font-medium">Market Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cashFlowData.map((entry, index) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          <td className="p-3">{entry.navDate}</td>
                          <td className="p-3">{entry.nav.toFixed(4)}</td>
                          <td className="p-3">{entry.cumulativeUnits.toFixed(3)}</td>
                          <td className="p-3">{formatCurrency(entry.cumulativeInvestedAmount)}</td>
                          <td className="p-3">{formatCurrency(entry.marketValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
