import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  LayoutGrid,
  Check,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { initialChoice, layouts, properties, type Choice } from "./properties";
import { averageSavings } from "./savings";
import type { mount } from "./garden";

function Model({ choice }: { choice: Choice }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useRef<ReturnType<typeof mount> | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const property = properties[choice.index];
  useEffect(() => {
    let active = true;
    const state = {
      type: property!.type,
      variant: choice.variant,
      count: choice.count,
      layout: choice.layout,
    };
    import("./garden.js")
      .then(({ mount }) => {
        if (!active || !canvas.current) return;
        if (!model.current) model.current = mount(canvas.current, state);
        else model.current.update(state);
        setReady(true);
      })
      .catch(() => {
        if (active) {
          setReady(false);
          setFailed(true);
        }
      });
    return () => {
      active = false;
    };
  }, [choice, property]);
  useEffect(
    () => () => {
      model.current?.destroy();
      model.current = undefined;
    },
    [],
  );
  return (
    <>
      <canvas
        ref={canvas}
        tabIndex={ready ? 0 : -1}
        aria-label={`${property!.name} in 3D. Drag or use arrow keys to rotate.`}
        className={`h-full w-full cursor-grab active:cursor-grabbing scale-[1.035] ${ready ? "" : "invisible"}`}
      />
      {!ready && failed && (
        <img
          className="absolute inset-0 w-full h-full object-contain p-2"
          src={property!.image.url}
          alt={property!.name}
        />
      )}
      {ready && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Reset view"
          title="Reset view"
          className="absolute bottom-0 right-0 rounded-full text-primary"
          onClick={() => model.current?.reset()}
        >
          <RotateCcw />
        </Button>
      )}
      {choice.count > 12 && (
        <span className="absolute bottom-1 left-1 text-xs text-muted-foreground">
          Showing 12 of {choice.count}
        </span>
      )}
    </>
  );
}

export default function PropertyPicker({
  saved,
  onChoose,
  seller = false,
}: {
  saved: Choice | null;
  onChoose: (choice: Choice | null) => void;
  /** The seller form: no buyer savings, and wording for someone who already owns the property. */
  seller?: boolean;
}) {
  const savings = (type: string) => (seller ? undefined : averageSavings[type]);
  const [choice, set] = useState<Choice>(saved ?? initialChoice);
  const [quantity, setQuantity] = useState(String(choice.count));
  const { index, variant, count, layout } = choice;
  const property = properties[index];
  const select = (i: number) => {
    const next = (i + properties.length) % properties.length;
    if (next !== index)
      set({
        ...choice,
        index: next,
        variant: Object.keys(properties[next]!.options)[0]!,
      });
  };
  const adjust = (value: string) => {
    if (!/^\d{0,6}$/.test(value)) return;
    setQuantity(value);
    if (+value > 0)
      set({
        ...choice,
        count: +value,
        layout: +value === 1 ? "together" : layout,
      });
  };
  const arrow =
    "rounded-none text-primary hover:bg-primary/5 hover:text-primary [&_svg]:size-5";
  return (
    <div className="grid items-center gap-1 -mt-2 -mb-7 sm:-mb-10 md:grid-cols-[minmax(0,1fr)_minmax(290px,39%)] md:gap-5 lg:gap-7">
      <div className="relative aspect-[1.15] max-h-[475px] w-full min-w-0 overflow-hidden">
        <Model choice={choice} />
      </div>
      <div className="min-w-0 space-y-3 lg:space-y-4 md:self-start md:pt-5 lg:pt-8">
        <div
          role="group"
          aria-label="Browse property types"
          className="flex items-center justify-between border-b border-primary/30 pb-1.5"
        >
          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="link"
                className="h-11 px-0 text-sm font-semibold lg:text-base"
              >
                <LayoutGrid /> View all {properties.length}
              </Button>
            </DialogTrigger>
            <DialogContent
              aria-describedby={undefined}
              className="max-h-[92dvh] w-[96%] max-w-5xl grid-rows-[auto_minmax(0,1fr)] gap-2 p-3 sm:p-7 sm:rounded-none"
            >
              <DialogTitle className="pr-7 font-display text-2xl font-normal tracking-normal sm:text-3xl">
                Select a property type
              </DialogTitle>
              <div className="grid grid-cols-2 gap-3 overflow-y-auto overscroll-contain p-1 md:grid-cols-4">
                {properties.map((item, i) => (
                  <DialogClose asChild key={item.type}>
                    <Button
                      variant="ghost"
                      aria-pressed={i === index}
                      onClick={() => select(i)}
                      className={`group relative h-auto min-w-0 flex-col justify-start whitespace-normal rounded-none border-b-2 px-1 py-3 font-display text-lg font-normal leading-tight hover:bg-primary/5 hover:text-primary sm:text-xl ${i === index ? "border-primary bg-primary/5 text-primary" : "border-border text-foreground"}`}
                    >
                      <img
                        src={item.image.url}
                        alt=""
                        className="h-28 w-full object-contain motion-safe:transition-transform motion-safe:group-hover:scale-105 sm:h-40"
                      />
                      {item.name}
                      {savings(item.type) && (
                        <span className="mt-1 font-sans text-xs text-primary">
                          Approx. savings {savings(item.type)}
                        </span>
                      )}
                      {i === index && (
                        <Check className="absolute right-2 top-2" />
                      )}
                    </Button>
                  </DialogClose>
                ))}
              </div>
            </DialogContent>
          </Dialog>
          <div className="flex items-center gap-1 sm:gap-2">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Previous property type"
              title={
                properties[(index + properties.length - 1) % properties.length]!
                  .name
              }
              onClick={() => select(index - 1)}
              className="h-11 w-11 rounded-full border border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground [&_svg]:size-5"
            >
              <ArrowLeft />
            </Button>
            <span className="min-w-12 text-center text-sm tabular-nums text-muted-foreground">
              <span className="font-semibold text-foreground">{index + 1}</span>{" "}
              / {properties.length}
            </span>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Next property type"
              title={properties[(index + 1) % properties.length]!.name}
              onClick={() => select(index + 1)}
              className="h-11 w-11 rounded-full border border-primary/30 text-primary hover:bg-primary hover:text-primary-foreground [&_svg]:size-5"
            >
              <ArrowRight />
            </Button>
          </div>
        </div>
        <div aria-live="polite" className="text-center md:text-left">
          <h3 className="font-display text-3xl lg:text-4xl leading-tight text-foreground">
            {property!.name}
          </h3>
          <p className="mt-2 text-base leading-relaxed text-foreground/80">
            {property!.description}
          </p>
          {savings(property!.type) && (
            <p className="mt-3 inline-flex items-baseline gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary">
              <span>Approx. savings</span>
              <strong className="font-semibold tabular-nums">
                {savings(property!.type)}
              </strong>
            </p>
          )}
        </div>
        {Object.keys(property!.options).length > 1 && (
          <div
            role="group"
            aria-label="Configuration"
            className="flex flex-wrap gap-x-5 gap-y-1 border-b border-primary/20"
          >
            {Object.entries(property!.options).map(([key, label]) => (
              <Button
                key={key}
                variant="ghost"
                className={`-mb-px rounded-none border-b-2 px-0 hover:bg-transparent hover:text-primary ${key === variant ? "border-primary text-primary font-semibold" : "border-transparent text-muted-foreground"}`}
                aria-pressed={key === variant}
                onClick={() => set({ ...choice, variant: key })}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between gap-2 text-sm">
          <label htmlFor="model-count">Number of {property!.plural}</label>
          <div className="flex items-center border-b border-primary/30">
            <Button
              variant="ghost"
              size="icon"
              className={arrow}
              disabled={count <= 1}
              aria-label="Remove one"
              onClick={() => adjust(String(count - 1))}
            >
              <Minus />
            </Button>
            <input
              id="model-count"
              inputMode="numeric"
              className="w-14 bg-transparent text-center text-base"
              value={quantity}
              onChange={(e) => adjust(e.target.value)}
              onBlur={() => setQuantity(String(count))}
            />
            <Button
              variant="ghost"
              size="icon"
              className={arrow}
              disabled={count >= 999999}
              aria-label="Add one"
              onClick={() => adjust(String(count + 1))}
            >
              <Plus />
            </Button>
          </div>
        </div>
        {count > 1 && (
          <label className="flex items-center justify-between gap-2 text-sm">
            Arrangement
            <select
              className="h-10 rounded-none border-b border-primary/30 bg-background px-2"
              value={layout}
              onChange={(e) => set({ ...choice, layout: e.target.value })}
            >
              {Object.entries(layouts).map(([key, label]) => (
                <option value={key} key={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="flex flex-col items-center gap-1">
          <Button
            size="lg"
            className="w-full h-12 justify-between rounded-none px-5 text-base"
            disabled={!Number(quantity)}
            onClick={() => onChoose(choice)}
          >
            {seller ? "This is what I own" : "Choose this type"} <ArrowRight />
          </Button>
          <Button
            variant="link"
            className="mx-auto px-2"
            onClick={() => onChoose(null)}
          >
            {seller ? "Mine isn’t shown" : "I’m not sure"}
          </Button>
        </div>
      </div>
    </div>
  );
}
