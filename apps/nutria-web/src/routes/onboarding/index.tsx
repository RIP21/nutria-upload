import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router"
import { ChevronsUpDownIcon } from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "#components/ui/button.js"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card.js"
import { Chatbot } from "#components/chatbot.js"
import { Checkbox } from "#components/ui/checkbox.js"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "#components/ui/form.js"
import { Input } from "#components/ui/input.js"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "#components/ui/popover.js"
import { Textarea } from "#components/ui/textarea.js"
import { authClient } from "#lib/auth-client.js"
import { cn } from "#lib/utils.js"
import {
  allergensQueryOptions,
  dietTypesQueryOptions,
  groceryStoresQueryOptions,
  mealTypesQueryOptions,
} from "#lib/queries/constants.js"
import { markUserOnboarded, meQueryOptions } from "#lib/queries/me.js"
import {
  updateUserPreferences,
  type UpdateUserPreferencesInput,
} from "#lib/queries/user-preferences.js"

const onboardingFormSchema = z.object({
  kcalTarget: z.string().optional(),
  notes: z.string().optional(),
  dietTypeIds: z.array(z.number()),
  allergenIds: z.array(z.number()),
  enabledMealTypeIds: z.array(z.number()),
  groceryStoreId: z.number().optional(),
})

type OnboardingFormValues = z.infer<typeof onboardingFormSchema>

export const Route = createFileRoute("/onboarding/")({
  beforeLoad: async ({ context }) => {
    const session = await authClient.getSession()

    if (!session.data) {
      throw redirect({
        to: "/login",
      })
    }

    // Load app user info
    const me =  await context.queryClient.ensureQueryData(meQueryOptions())

    // Redirect to dashboard if preferences already exist
    if (me.isOnboarded) {
      throw redirect({
        to: "/dashboard",
      })
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: dietTypes = [] } = useQuery(dietTypesQueryOptions())
  const { data: allergens = [] } = useQuery(allergensQueryOptions())
  const { data: mealTypes = [] } = useQuery(mealTypesQueryOptions())
  const { data: groceryStores = [] } = useQuery(groceryStoresQueryOptions())

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingFormSchema),
    defaultValues: {
      kcalTarget: undefined,
      notes: "",
      dietTypeIds: [],
      allergenIds: [],
      enabledMealTypeIds: [],
      groceryStoreId: undefined,
    },
  })

  const mutation = useMutation({
    mutationFn: async (values: OnboardingFormValues) => {
      const kcalTarget =
        values.kcalTarget && values.kcalTarget.trim() !== ""
          ? Number(values.kcalTarget)
          : undefined

      const input: UpdateUserPreferencesInput = {
        kcalTarget,
        notes: values.notes || undefined,
        dietTypeIds: values.dietTypeIds,
        allergenIds: values.allergenIds,
        enabledMealTypeIds: values.enabledMealTypeIds,
        groceryStoreId: values.groceryStoreId,
      }
      await updateUserPreferences(input)
      await markUserOnboarded()
    },
    onSuccess: async () => {
      // Refetch queries to ensure fresh data before navigation
      await queryClient.refetchQueries({
        queryKey: ["user-preferences"],
      })
      await queryClient.refetchQueries({
        queryKey: ["me"],
      })
      // Navigate to dashboard
      await navigate({ to: "/dashboard" })
    },
  })

  const onSubmit = (values: OnboardingFormValues) => {
    mutation.mutate(values)
  }

  // Handle tool calls from chatbot to fill form fields
  const handleToolCall = (toolCall: { toolName: string; args: Record<string, unknown> }) => {
    console.log("🔧 Handling tool call:", toolCall)
    
    const { fieldName, value } = toolCall.args
    const normalizedFieldName = String(fieldName).toLowerCase().replace(/\s+/g, "_")
    
    // Map chatbot field names to form field names
    const fieldMapping: Record<string, keyof OnboardingFormValues> = {
      calorie_goal: "kcalTarget",
      calorie_goals: "kcalTarget",
      kcal_target: "kcalTarget",
      calories: "kcalTarget",
      calorie: "kcalTarget",
      daily_calorie_target: "kcalTarget",
      notes: "notes",
      dietary_notes: "notes",
      preferences: "notes",
      diet_types: "dietTypeIds",
      diet_type: "dietTypeIds",
      dietary_preferences: "dietTypeIds",
      allergens: "allergenIds",
      allergies: "allergenIds",
      meal_types: "enabledMealTypeIds",
      meals: "enabledMealTypeIds",
      grocery_store: "groceryStoreId",
      store: "groceryStoreId",
      preferred_store: "groceryStoreId",
    }
    
    const formFieldName = fieldMapping[normalizedFieldName]
    
    if (!formFieldName) {
      console.warn(`⚠️ Unknown field name: ${String(fieldName)}`)
      return
    }

    // Handle grocery store (single selection by name)
    if (formFieldName === "groceryStoreId") {
      const storeName = String(value).trim()
      console.log(`🔍 Looking up grocery store:`, storeName)
      
      const matchedStore = groceryStores.find(store => 
        store.name.toLowerCase().includes(storeName.toLowerCase()) ||
        storeName.toLowerCase().includes(store.name.toLowerCase()) ||
        store.code.toLowerCase() === storeName.toLowerCase()
      )
      
      if (matchedStore) {
        console.log(`✅ Setting form field "${formFieldName}" to ID:`, matchedStore.id)
        form.setValue(formFieldName, matchedStore.id)
      } else {
        console.warn(`⚠️ No matching grocery store found for: ${storeName}`)
        console.log("Available stores:", groceryStores.map(s => s.name).join(", "))
      }
      return
    }

    // Handle array fields (diet types, allergens, meal types)
    if (formFieldName === "dietTypeIds" || formFieldName === "allergenIds" || formFieldName === "enabledMealTypeIds") {
      // Parse the value as array of strings (names)
      let names: string[] = []
      if (typeof value === "string") {
        // Split by comma or use as single value
        names = value.includes(",") ? value.split(",").map(s => s.trim()) : [value.trim()]
      } else if (Array.isArray(value)) {
        names = value.map(v => String(v).trim())
      } else {
        names = [String(value).trim()]
      }

      console.log(`🔍 Looking up IDs for ${formFieldName}:`, names)
      
      // Debug: log available options
      if (formFieldName === "dietTypeIds") {
        console.log("Available diet types:", dietTypes)
      } else if (formFieldName === "allergenIds") {
        console.log("Available allergens:", allergens)
      } else if (formFieldName === "enabledMealTypeIds") {
        console.log("Available meal types:", mealTypes)
      }

      // Look up IDs based on names
      let ids: number[] = []
      
      if (formFieldName === "dietTypeIds") {
        ids = dietTypes
          .filter(dt => dt.name && names.some(name => 
            dt.name.toLowerCase().includes(name.toLowerCase()) || 
            name.toLowerCase().includes(dt.name.toLowerCase())
          ))
          .map(dt => dt.id)
      } else if (formFieldName === "allergenIds") {
        ids = allergens
          .filter(a => a.name && names.some(name => 
            a.name.toLowerCase().includes(name.toLowerCase()) || 
            name.toLowerCase().includes(a.name.toLowerCase())
          ))
          .map(a => a.id)
      } else if (formFieldName === "enabledMealTypeIds") {
        ids = mealTypes
          .filter(mt => (mt.name || mt.displayName) && names.some(name => {
            const mtName = mt.name?.toLowerCase() || ""
            const mtDisplay = mt.displayName?.toLowerCase() || ""
            const searchName = name.toLowerCase()
            return mtName.includes(searchName) || 
                   mtDisplay.includes(searchName) ||
                   searchName.includes(mtName) ||
                   searchName.includes(mtDisplay)
          }))
          .map(mt => mt.id)
      }

      if (ids.length > 0) {
        console.log(`✅ Setting form field "${formFieldName}" to IDs:`, ids)
        form.setValue(formFieldName, ids)
      } else {
        console.warn(`⚠️ No matching items found for: ${names.join(", ")}`)
      }
    } else {
      // Handle simple text/number fields
      console.log(`✅ Setting form field "${formFieldName}" to:`, value)
      form.setValue(formFieldName, String(value))
    }
  }

  return (
    <div className="min-h-svh w-full overflow-y-auto p-4 pb-24 md:p-10 md:pb-10">
      <Chatbot 
        initialMessage="Hi! I'm Nutria, your meal planning assistant 🥗 I'm here to help you set up your profile. Feel free to ask me any questions about your dietary preferences, meal planning, or how to fill out this form!"
        showHint={true}
        onToolCall={handleToolCall}
      />
      <div className="mx-auto w-full max-w-2xl pt-6 md:pt-10">
        <Card>
          <CardHeader>
            <CardTitle>Welcome to Nutria!</CardTitle>
            <CardDescription>
              Let&apos;s set up your preferences to get started. You can always update these later.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="kcalTarget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Daily Calorie Target (optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="2000"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(e) => field.onChange(e.target.value)}
                        />
                      </FormControl>
                      <FormDescription>
                        Set your daily calorie goal in kcal. Leave empty to skip for now.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Any dietary notes or preferences..."
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Add any additional notes about your dietary preferences or restrictions.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dietTypeIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Diet Types (optional)</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn(
                                "w-full justify-between",
                                !field.value?.length && "text-muted-foreground",
                              )}
                            >
                              {field.value?.length
                                ? `${field.value.length} selected`
                                : "Select diet types"}
                              <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" align="start">
                          <div className="max-h-64 overflow-auto p-4">
                            {dietTypes.map((dietType) => (
                              <div key={dietType.id} className="flex items-center space-x-2 py-2">
                                <Checkbox
                                  checked={field.value?.includes(dietType.id)}
                                  onCheckedChange={(checked) => {
                                    const newValue = checked
                                      ? [...(field.value || []), dietType.id]
                                      : field.value?.filter((id) => id !== dietType.id) || []
                                    field.onChange(newValue)
                                  }}
                                />
                                <label className="text-sm cursor-pointer flex-1">{dietType.name}</label>
                              </div>
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Select any diet types that apply to your preferences.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="allergenIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Allergens (optional)</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn(
                                "w-full justify-between",
                                !field.value?.length && "text-muted-foreground",
                              )}
                            >
                              {field.value?.length
                                ? `${field.value.length} selected`
                                : "Select allergens"}
                              <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" align="start">
                          <div className="max-h-64 overflow-auto p-4">
                            {allergens.map((allergen) => (
                              <div key={allergen.id} className="flex items-center space-x-2 py-2">
                                <Checkbox
                                  checked={field.value?.includes(allergen.id)}
                                  onCheckedChange={(checked) => {
                                    const newValue = checked
                                      ? [...(field.value || []), allergen.id]
                                      : field.value?.filter((id) => id !== allergen.id) || []
                                    field.onChange(newValue)
                                  }}
                                />
                                <label className="text-sm cursor-pointer flex-1">{allergen.name}</label>
                              </div>
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Select any allergens you need to avoid.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="enabledMealTypeIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meal Types (optional)</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn(
                                "w-full justify-between",
                                !field.value?.length && "text-muted-foreground",
                              )}
                            >
                              {field.value?.length
                                ? `${field.value.length} selected`
                                : "Select meal types"}
                              <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" align="start">
                          <div className="max-h-64 overflow-auto p-4">
                            {mealTypes.map((mealType) => (
                              <div key={mealType.id} className="flex items-center space-x-2 py-2">
                                <Checkbox
                                  checked={field.value?.includes(mealType.id)}
                                  onCheckedChange={(checked) => {
                                    const newValue = checked
                                      ? [...(field.value || []), mealType.id]
                                      : field.value?.filter((id) => id !== mealType.id) || []
                                    field.onChange(newValue)
                                  }}
                                />
                                <label className="text-sm cursor-pointer flex-1">{mealType.displayName}</label>
                              </div>
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Select which meal types you want to track.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="groceryStoreId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred Grocery Store (optional)</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn(
                                "w-full justify-between",
                                !field.value && "text-muted-foreground",
                              )}
                            >
                              {field.value
                                ? groceryStores.find((store) => store.id === field.value)?.name
                                : "Select a grocery store"}
                              <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-full p-0" align="start">
                          <div className="max-h-64 overflow-auto p-4">
                            {groceryStores.map((store) => (
                              <div
                                key={store.id}
                                className={cn(
                                  "flex cursor-pointer items-center rounded-sm px-2 py-1.5 text-sm hover:bg-accent",
                                  field.value === store.id && "bg-accent",
                                )}
                                onClick={() => {
                                  field.onChange(store.id)
                                }}
                              >
                                {store.name}
                              </div>
                            ))}
                          </div>
                        </PopoverContent>
                      </Popover>
                      <FormDescription>
                        Choose your preferred grocery store for shopping links.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-4">
                  <Button type="submit" disabled={mutation.isPending} className="flex-1">
                    {mutation.isPending ? "Saving..." : "Complete Setup"}
                  </Button>
                </div>

                {mutation.isError && (
                  <p className="text-sm text-red-500">
                    Failed to save preferences. Please try again.
                  </p>
                )}
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
