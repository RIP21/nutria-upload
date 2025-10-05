import { createFileRoute, redirect } from "@tanstack/react-router"
import { Calendar, RotateCcw, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import useEmblaCarousel from "embla-carousel-react"
import type { EmblaCarouselType } from "embla-carousel"

import { Button } from "#components/ui/button.js"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#components/ui/card.js"
import { Chatbot } from "#components/chatbot.js"
import { FirstTimeLoading } from "#components/first-time-loading.js"
import { Field, FieldGroup, FieldLabel } from "#components/ui/field.js"
import { Input } from "#components/ui/input.js"
import { Checkbox } from "#components/ui/checkbox.js"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "#components/ui/dialog.js"
import { Skeleton } from "#components/ui/skeleton.js"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#components/ui/tabs.js"
import { Toaster, toast } from "#components/ui/sonner.js"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#components/ui/select.js"
import { authClient, useSession } from "#lib/auth-client.js"
import { api } from "#lib/api.js"
import type { Allergen, DayMealPlan, DietType, GroceryStore, MealType, UserPreferencesResponse } from "#lib/types.js"

// Custom CSS for card carousel
const carouselStyles = `
  .embla {
    overflow: visible;
    position: relative;
  }
  .embla__container {
    display: flex;
    align-items: flex-start;
    padding: 2rem 0;
    backface-visibility: hidden;
  }
  .embla__slide {
    flex: 0 0 50%;
    min-width: 0;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    padding: 0 1rem;
    transition: transform 600ms cubic-bezier(0.25, 0.46, 0.45, 0.94),
                opacity 600ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
    transform: scale(0.85);
    opacity: 0.5;
  }
  .embla__slide.is-active {
    transform: scale(1);
    opacity: 1;
    z-index: 10;
  }
  @media (max-width: 1024px) {
    .embla__slide {
      flex: 0 0 80%;
    }
  }
  @media (max-width: 640px) {
    .embla {
      overflow: hidden;
    }
    .embla__container {
      padding: 1rem 0 2rem;
      align-items: flex-start;
    }
    .embla__slide {
      flex: 0 0 100%;
      padding: 0;
      transform: scale(1);
      opacity: 1;
    }
  }
`

export const Route = createFileRoute("/dashboard/")({
  beforeLoad: async () => {
    const session = await authClient.getSession()

    if (!session.data) {
      throw redirect({
        to: "/login",
      })
    }
  },
  component: RouteComponent,
})

// DayPlanCard Component
function DayPlanCard({
  date,
  plan,
  isActive,
  onRegenerate,
  regenerating,
  groceryStore,
}: {
  date: string
  plan: DayMealPlan
  isActive: boolean
  onRegenerate: () => void
  regenerating: boolean
  groceryStore: GroceryStore | null
}) {
  const dateLabel = new Date(date).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  })

  return (
    <Card className={`mx-auto w-full max-w-2xl shadow-2xl transition-shadow ${isActive ? "shadow-primary/20" : ""}`}>
      <CardHeader className="px-4 pb-2 pt-3 sm:px-6 sm:pb-3 sm:pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="flex items-center gap-2 text-base leading-tight sm:text-lg">
              <Calendar className="size-4 flex-shrink-0" />
              <span className="truncate">{dateLabel}</span>
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs leading-tight sm:text-sm">
              Total kcal: {plan.totalKcal ?? "—"}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" disabled={regenerating} onClick={onRegenerate} className="flex-shrink-0">
            <RotateCcw className={`size-4 ${regenerating ? "animate-spin" : ""}`} />
            <span className="sr-only">Regenerate</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-2 sm:px-6 sm:pb-6 sm:pt-3">
        {Array.isArray(plan.meals) && plan.meals.length ? (
          <Tabs defaultValue={"0"} className="w-full">
            <TabsList className="mb-3 flex h-auto w-full flex-wrap gap-2">
              {plan.meals.map((m, idx) => {
                const value = String(idx)
                return (
                  <TabsTrigger key={`tab-${value}`} value={value} className="flex-1 min-w-[calc(33.333%-0.5rem)] capitalize sm:flex-initial sm:min-w-0">
                    {m.mealType}
                  </TabsTrigger>
                )
              })}
            </TabsList>
            {plan.meals.map((m, idx) => {
              const value = String(idx)
              return (
                <TabsContent key={`panel-${value}`} value={value}>
                  <div className="space-y-4">
                    <div className="rounded-md border p-3 sm:p-4">
                      <div className="font-medium text-sm sm:text-base">{m.recipe.name}</div>
                      <div className="text-muted-foreground mt-1 text-xs sm:text-sm">{m.recipe.description ?? ""}</div>
                    </div>
                    <div className="rounded-md border p-3 sm:p-4">
                      <div className="mb-3 font-medium text-sm sm:text-base">Ingredients</div>
                      <ol className="list-inside list-decimal space-y-2 text-xs sm:text-sm">
                        {(m.recipe.ingredients ?? []).map((ing, iIdx) => {
                          // Generate search URL on-the-fly if store is selected
                          // Fallback to ing.name for backward compatibility with old meal plans
                          const searchQuery = ing.searchQuery || ing.name
                          const searchUrl = groceryStore
                            ? groceryStore.searchUrlPattern.replace('{query}', encodeURIComponent(searchQuery))
                            : null
                          
                          return (
                            <li key={iIdx} className="flex items-start justify-between gap-2">
                              <span className="min-w-0 flex-1 break-words">
                                {ing.name}
                                {typeof ing.quantity === "number" && ing.unit ? ` — ${ing.quantity} ${ing.unit}` : ""}
                              </span>
                              {searchUrl && (
                                <a
                                  href={searchUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:text-primary/80 inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap text-xs transition-colors"
                                  title={`Search ${groceryStore.name} for ${ing.name}`}
                                >
                                  <span>Buy</span>
                                  <ExternalLink className="size-3" />
                                </a>
                              )}
                            </li>
                          )
                        })}
                      </ol>
                      {Array.isArray(m.recipe.instructions) && m.recipe.instructions.length > 0 ? (
                        <>
                          <div className="mt-4 font-medium text-sm sm:text-base">Instructions</div>
                          <ol className="mt-2 list-inside list-decimal space-y-2 text-xs sm:text-sm">
                            {m.recipe.instructions.map((step, sIdx) => (
                              <li key={step.stepNo ?? sIdx} className="break-words">{step.text}</li>
                            ))}
                          </ol>
                        </>
                      ) : null}
                    </div>
                  </div>
                </TabsContent>
              )
            })}
          </Tabs>
        ) : (
          <div className="text-muted-foreground text-sm">No meals planned</div>
        )}
      </CardContent>
    </Card>
  )
}

function RouteComponent() {
  const { data: session } = useSession()
  const [initialLoading, setInitialLoading] = useState(true)
  // Check localStorage synchronously during initialization to avoid race condition
  const [isFirstVisit, setIsFirstVisit] = useState(() => {
    const hasVisitedDashboard = localStorage.getItem("hasVisitedDashboard")
    console.log("🔍 Dashboard first visit check:", { hasVisitedDashboard, isFirstVisit: !hasVisitedDashboard })
    if (!hasVisitedDashboard) {
      localStorage.setItem("hasVisitedDashboard", "true")
      console.log("✅ Marked as visited, showing loading screen")
      return true
    }
    console.log("⏭️ Already visited, skipping loading screen")
    return false
  })
  const [loadingDates, setLoadingDates] = useState<Set<string>>(new Set())
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [preferences, setPreferences] = useState<UserPreferencesResponse | null>(null)
  const [mealTypes, setMealTypes] = useState<MealType[]>([])
  const [dietTypes, setDietTypes] = useState<DietType[]>([])
  const [allergens, setAllergens] = useState<Allergen[]>([])
  const [groceryStores, setGroceryStores] = useState<GroceryStore[]>([])
  const [currentIndex, setCurrentIndex] = useState<number>(1)
  const [dayPlans, setDayPlans] = useState<Map<string, DayMealPlan>>(new Map())
  const [showPrefs, setShowPrefs] = useState(false)
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    startIndex: 1, 
    loop: false, 
    duration: 40,
    align: 'center',
  })

  const userId = session?.user?.id ?? ""

  // Get the selected grocery store (or default to first one)
  const selectedGroceryStore = useMemo(() => {
    if (!groceryStores.length) return null
    if (preferences?.groceryStoreId) {
      return groceryStores.find((s) => s.id === preferences.groceryStoreId) ?? groceryStores[0]
    }
    return groceryStores[0] // Default to first store (Auchan)
  }, [groceryStores, preferences?.groceryStoreId])

  const dates = useMemo(() => {
    const today = new Date()
    const result: string[] = []
    for (let i = -1; i <= 5; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() + i)
      result.push(d.toISOString().slice(0, 10))
    }
    return result
  }, [])

  const selectedDate = dates[currentIndex] ?? dates[1]

  // Embla carousel callbacks
  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi])

  const onSelect = useCallback((api: EmblaCarouselType) => {
    setCurrentIndex(api.selectedScrollSnap())
  }, [])

  useEffect(() => {
    if (!emblaApi) return
    onSelect(emblaApi)
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi, onSelect])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        setInitialLoading(true)
        const [mealTypesRes, dietTypesRes, allergensRes, groceryStoresRes, prefs] = await Promise.all([
          api.getMealTypes().catch(() => ({ mealTypes: [] as MealType[] })),
          api.getDietTypes().catch(() => ({ dietTypes: [] as DietType[] })),
          api.getAllergens().catch(() => ({ allergens: [] as Allergen[] })),
          api.getGroceryStores().catch(() => ({ groceryStores: [] as GroceryStore[] })),
          userId ? api.getUserPreferences(userId) : Promise.resolve(null),
        ])
        if (cancelled) return
        setMealTypes(mealTypesRes.mealTypes)
        setDietTypes(dietTypesRes.dietTypes)
        setAllergens(allergensRes.allergens)
        setGroceryStores(groceryStoresRes.groceryStores)
        setPreferences(prefs)
      } catch {
        // ignore
      }
      // Don't set initialLoading to false yet - wait for meal plans to start loading
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!userId) return
      
      // Mark all dates as loading
      setLoadingDates(new Set(dates))
      
      // Fetch meal plans incrementally (not all at once)
      dates.forEach(async (date) => {
        try {
          const plan = await api.generateMealPlanForDay({ date })
          if (cancelled) return
          
          // Update plan for this specific date
          setDayPlans((prev) => new Map(prev).set(date, plan))
          
          // Remove from loading set
          setLoadingDates((prev) => {
            const next = new Set(prev)
            next.delete(date)
            
            // Hide initial loading screen after ALL plans load
            if (next.size === 0) {
              console.log("🎯 All meal plans loaded, hiding loading screen")
              setInitialLoading(false)
            }
            
            return next
          })
        } catch (error) {
          console.error(`Failed to load meal plan for ${date}:`, error)
          // Still remove from loading even on error
          setLoadingDates((prev) => {
            const next = new Set(prev)
            next.delete(date)
            
            // Hide loading screen if all are done (including errors)
            if (next.size === 0) {
              console.log("🎯 All meal plans processed (some may have failed), hiding loading screen")
              setInitialLoading(false)
            }
            
            return next
          })
        }
      })
      
      // Fallback: hide loading screen after 10 seconds even if some plans didn't load
      setTimeout(() => {
        if (!cancelled) {
          console.log("⏱️ Fallback timeout reached, hiding loading screen")
          setInitialLoading(false)
        }
      }, 10000)
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [userId, dates])

  const handleRegenerate = async () => {
    try {
      setRegenerating(true)
      const date = selectedDate
      const plan = await api.generateMealPlanForDay({ date })
      setDayPlans((prev) => new Map(prev.set(date, plan)))
      toast.success("Regenerated plan for " + new Date(date).toLocaleDateString())
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : "Failed to regenerate plan"
      toast.error(errorMsg)
    } finally {
      setRegenerating(false)
    }
  }

  const handleSavePreferences = async (prefs: UserPreferencesResponse) => {
    try {
      setSavingPrefs(true)
      await api.updateUserPreferences({
        kcalTarget: prefs.kcalTarget ?? undefined,
        notes: prefs.notes ?? undefined,
        groceryStoreId: prefs.groceryStoreId ?? undefined,
        dietTypeIds: prefs.dietTypeIds,
        allergenIds: prefs.allergenIds,
        enabledMealTypeIds: prefs.enabledMealTypeIds,
      })
      toast.success("Preferences saved")
    } catch (e) {
      toast.error("Failed to save preferences")
    } finally {
      setSavingPrefs(false)
    }
  }

  const handleSignOut = async () => {
    await authClient.signOut()
    window.location.href = "/login"
  }

  // Show first-time loading screen
  if (initialLoading && isFirstVisit) {
    console.log("🎉 Rendering FirstTimeLoading screen!", { initialLoading, isFirstVisit })
    return (
      <>
        <style>{carouselStyles}</style>
        <Toaster richColors />
        {/* Header */}
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-14 max-w-screen-2xl items-center justify-between px-4 md:px-6">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold md:text-xl">Nutria</h1>
              <span className="text-muted-foreground hidden text-sm md:inline">• Meal Planner</span>
            </div>
          </div>
        </header>
        <FirstTimeLoading />
      </>
    )
  }
  
  console.log("📊 Rendering main dashboard", { initialLoading, isFirstVisit, dayPlansCount: dayPlans.size })

  return (
    <>
      <style>{carouselStyles}</style>
      <Toaster richColors />
      <Chatbot 
        initialMessage="Hi! I'm Nutria, your meal planning assistant 🥗 I can help you with your meal plans, preferences, and answer any questions about nutrition."
      />
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 max-w-screen-2xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold md:text-xl">Nutria</h1>
            <span className="text-muted-foreground hidden text-sm md:inline">• Meal Planner</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowPrefs(true)}>
              <span className="hidden sm:inline">Preferences</span>
              <span className="sm:hidden">Prefs</span>
            </Button>
            <Button onClick={handleSignOut} variant="outline" size="sm">
              <span className="hidden sm:inline">Sign Out</span>
              <span className="sm:hidden">Out</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-4 pb-8 md:p-6 lg:p-10">

      {/* Date Display with Navigation */}
      <div className="flex items-center justify-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={scrollPrev}
          disabled={currentIndex === 0}
          className="size-9"
        >
          <ChevronLeft className="size-4" />
          <span className="sr-only">Previous day</span>
        </Button>
        <div className="text-muted-foreground text-center text-sm">
          {new Date(selectedDate).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={scrollNext}
          disabled={currentIndex === dates.length - 1}
          className="size-9"
        >
          <ChevronRight className="size-4" />
          <span className="sr-only">Next day</span>
        </Button>
      </div>

      {/* 3D Carousel */}
      <div className="relative mx-auto w-full max-w-6xl px-0 sm:px-4">
        {initialLoading ? (
          <div className="mx-auto w-full max-w-2xl space-y-4 rounded-xl border bg-card p-4 shadow-lg sm:p-6">
            {/* Initial loading skeleton - shown only during preferences load */}
            <div className="space-y-2">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <div className="relative mx-auto w-full">
            <div className="embla" ref={emblaRef}>
              <div className="embla__container">
                {dates.map((date, idx) => {
                  const plan = dayPlans.get(date)
                  const isLoading = loadingDates.has(date)
                  const isActive = idx === currentIndex
                  
                  return (
                    <div key={date} className={`embla__slide ${isActive ? "is-active" : ""}`}>
                      {isLoading ? (
                        <div className="mx-auto w-full max-w-2xl space-y-4 rounded-xl border bg-card p-4 shadow-lg sm:p-6">
                          {/* Per-card shimmer skeleton */}
                          <div className="space-y-2">
                            <Skeleton className="h-8 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                          </div>
                          
                          <div className="flex gap-2">
                            <Skeleton className="h-10 w-24" />
                            <Skeleton className="h-10 w-24" />
                            <Skeleton className="h-10 w-24" />
                          </div>
                          
                          <div className="space-y-4">
                            <Skeleton className="h-6 w-2/3" />
                            <Skeleton className="h-20 w-full" />
                            
                            <div className="space-y-2">
                              <Skeleton className="h-5 w-32" />
                              <div className="space-y-2">
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-5/6" />
                                <Skeleton className="h-4 w-4/5" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-3/4" />
                              </div>
                            </div>
                            
                            <div className="space-y-2">
                              <Skeleton className="h-5 w-32" />
                              <div className="space-y-2">
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-5/6" />
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex gap-2 pt-4">
                            <Skeleton className="h-10 w-32" />
                          </div>
                        </div>
                      ) : plan ? (
                        <DayPlanCard
                          date={date}
                          plan={plan}
                          isActive={isActive}
                          onRegenerate={isActive ? handleRegenerate : () => {}}
                          regenerating={isActive && regenerating}
                          groceryStore={selectedGroceryStore}
                        />
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Preferences */}
      <Dialog open={showPrefs} onOpenChange={setShowPrefs}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Preferences</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel>Kcal target</FieldLabel>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1000}
                  max={5000}
                  value={preferences?.kcalTarget ?? ""}
                  onChange={(e) => setPreferences((p) => ({
                    ...(p ?? { kcalTarget: null, notes: null, groceryStoreId: null, dietTypeIds: [], allergenIds: [], enabledMealTypeIds: [], updatedAt: new Date().toISOString() }),
                    kcalTarget: e.target.value ? Number(e.target.value) : null,
                  }))}
                />
              </Field>
              <Field>
                <FieldLabel>Notes</FieldLabel>
                <Input
                  value={preferences?.notes ?? ""}
                  onChange={(e) => setPreferences((p) => ({
                    ...(p ?? { kcalTarget: null, notes: null, groceryStoreId: null, dietTypeIds: [], allergenIds: [], enabledMealTypeIds: [], updatedAt: new Date().toISOString() }),
                    notes: e.target.value || null,
                  }))}
                  placeholder="e.g., prefer quick dinners"
                />
              </Field>
            </div>

            <Field>
              <FieldLabel>Preferred Grocery Store</FieldLabel>
              <Select
                value={preferences?.groceryStoreId?.toString() ?? ""}
                onValueChange={(val) => setPreferences((p) => ({
                  ...(p ?? { kcalTarget: null, notes: null, groceryStoreId: null, dietTypeIds: [], allergenIds: [], enabledMealTypeIds: [], updatedAt: new Date().toISOString() }),
                  groceryStoreId: val ? Number(val) : null,
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a grocery store" />
                </SelectTrigger>
                <SelectContent>
                  {groceryStores.map((store) => (
                    <SelectItem key={store.id} value={store.id.toString()}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel>Enabled meals</FieldLabel>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                {mealTypes.map((mt) => {
                  const checked = preferences?.enabledMealTypeIds?.includes(mt.id) ?? false
                  return (
                    <label key={mt.id} className="flex cursor-pointer items-center gap-2 rounded-md border p-2">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(val) => {
                          setPreferences((p) => {
                            const prev = p ?? { kcalTarget: null, notes: null, groceryStoreId: null, dietTypeIds: [], allergenIds: [], enabledMealTypeIds: [], updatedAt: new Date().toISOString() }
                            const set = new Set(prev.enabledMealTypeIds)
                            if (val) set.add(mt.id)
                            else set.delete(mt.id)
                            return { ...prev, enabledMealTypeIds: Array.from(set) }
                          })
                        }}
                      />
                      <span>{mt.displayName}</span>
                    </label>
                  )
                })}
              </div>
            </Field>

            <Field>
              <FieldLabel>Diet types</FieldLabel>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                {dietTypes.map((dt) => {
                  const checked = preferences?.dietTypeIds?.includes(dt.id) ?? false
                  return (
                    <label key={dt.id} className="flex cursor-pointer items-center gap-2 rounded-md border p-2">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(val) => {
                          setPreferences((p) => {
                            const prev = p ?? { kcalTarget: null, notes: null, groceryStoreId: null, dietTypeIds: [], allergenIds: [], enabledMealTypeIds: [], updatedAt: new Date().toISOString() }
                            const set = new Set(prev.dietTypeIds)
                            if (val) set.add(dt.id)
                            else set.delete(dt.id)
                            return { ...prev, dietTypeIds: Array.from(set) }
                          })
                        }}
                      />
                      <span>{dt.name}</span>
                    </label>
                  )
                })}
              </div>
            </Field>

            <Field>
              <FieldLabel>Allergens to avoid</FieldLabel>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                {allergens.map((a) => {
                  const checked = preferences?.allergenIds?.includes(a.id) ?? false
                  return (
                    <label key={a.id} className="flex cursor-pointer items-center gap-2 rounded-md border p-2">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(val) => {
                          setPreferences((p) => {
                            const prev = p ?? { kcalTarget: null, notes: null, groceryStoreId: null, dietTypeIds: [], allergenIds: [], enabledMealTypeIds: [], updatedAt: new Date().toISOString() }
                            const set = new Set(prev.allergenIds)
                            if (val) set.add(a.id)
                            else set.delete(a.id)
                            return { ...prev, allergenIds: Array.from(set) }
                          })
                        }}
                      />
                      <span>{a.name}</span>
                    </label>
                  )
                })}
              </div>
            </Field>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowPrefs(false)}>Close</Button>
              <Button disabled={savingPrefs} onClick={() => preferences && handleSavePreferences(preferences)}>
                {savingPrefs ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </>
  )
}

export default RouteComponent