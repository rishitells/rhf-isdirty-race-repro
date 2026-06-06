import {
  Controller,
  FormProvider,
  useForm,
  useFormContext,
  useFormState,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({ field: z.string() });
type FV = z.infer<typeof schema>;

// Separate component that subscribes to isDirty (like a Save button).
// Only re-renders when RHF emits isDirty through _subjects.state.next.
function DirtyStatus() {
  const { isDirty } = useFormState<FV>();
  return (
    <p style={{ marginTop: 16 }}>
      isDirty = <b style={{ color: isDirty ? "green" : "red" }}>{String(isDirty)}</b>
    </p>
  );
}

// Component that owns the field via Controller.
function Field() {
  const { control } = useFormContext<FV>();
  return (
    <Controller
      name="field"
      control={control}
      render={({ field }) => (
        <div>
          <p>field.value = <b>"{field.value}"</b></p>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button
              onClick={() => {
                field.onChange("value-A");
                field.onChange("value-B");
              }}
            >
              Two field.onChange() calls (BUG)
            </button>
            <button onClick={() => field.onChange("value-B")}>
              Single field.onChange() call (OK)
            </button>
            <button onClick={() => field.onChange("initial")}>
              Reset
            </button>
          </div>
        </div>
      )}
    />
  );
}

export default function App() {
  const form = useForm<FV>({
    resolver: zodResolver(schema),
    defaultValues: { field: "initial" },
    mode: "onChange",
  });

  return (
    <FormProvider {...form}>
      <div style={{ padding: 32, fontFamily: "system-ui, sans-serif" }}>
        <h2>react-hook-form isDirty dropped by staleness guard</h2>
        <p style={{ color: "#666", fontSize: 14, maxWidth: 520 }}>
          When <code>field.onChange()</code> is called twice with different values
          in the same tick, <code>isDirty</code> is never communicated to
          {" "}<code>useFormState</code> subscribers in a separate component.
        </p>
        <div style={{ marginTop: 24 }}>
          <Field />
          <DirtyStatus />
        </div>
        <div style={{ marginTop: 24, fontSize: 13, color: "#888", maxWidth: 520 }}>
          <b>Steps:</b> Click "Two field.onChange() calls" — isDirty stays false.
          {" "}Click "Reset", then "Single field.onChange() call" — isDirty becomes true.
        </div>
      </div>
    </FormProvider>
  );
}
