"use client";

import React from "react";
import { TrendingUp } from "lucide-react";
import { Bar, BarChart, Cell, XAxis, ReferenceLine } from "recharts";
import { AnimatePresence, useMotionValueEvent, useSpring } from "framer-motion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChartConfig, ChartContainer } from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { JetBrains_Mono } from "next/font/google";

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const CHART_MARGIN = 35;

const COLORS = [
  "#F18585",
  "#F49C9C",
  "#F6AEAE",
  "#F8CACF",
  "#EED5FB",
  "#E4BEF8",
  "#D5A8F2",
  "#CB90F1",
  "#C174F2",
];

interface ChartData {
  month: string;
  desktop: number;
}

interface ValueLineBarChartProps {
  data: ChartData[];
  title: string;
  description: string;
  percentageChange: number;
  config?: ChartConfig;
}

export function ValueLineBarChart({
  data,
  description,
  percentageChange,
  config = {
    desktop: {
      label: "Desktop",
      color: "var(--secondary-foreground)",
    },
  },
}: ValueLineBarChartProps) {
  const [activeIndex, setActiveIndex] = React.useState<number | undefined>(
    undefined
  );
  const [containerWidth, setContainerWidth] = React.useState(0);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (containerRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setContainerWidth(entry.contentRect.width);
        }
      });

      resizeObserver.observe(containerRef.current);
      return () => resizeObserver.disconnect();
    }
  }, []);

  const maxValueIndex = React.useMemo(() => {
    if (activeIndex !== undefined) {
      return { index: activeIndex, value: data[activeIndex].desktop };
    }
    return data.reduce(
      (max, item, index) =>
        item.desktop > max.value ? { index, value: item.desktop } : max,
      { index: 0, value: 0 }
    );
  }, [activeIndex, data]);

  const maxValueIndexSpring = useSpring(maxValueIndex.value, {
    stiffness: 100,
    damping: 20,
  });

  const [springyValue, setSpringyValue] = React.useState(maxValueIndex.value);

  useMotionValueEvent(maxValueIndexSpring, "change", (latest) => {
    setSpringyValue(Number(latest.toFixed(0)));
  });

  React.useEffect(() => {
    maxValueIndexSpring.set(maxValueIndex.value);
  }, [maxValueIndex.value, maxValueIndexSpring]);

  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="space-y-0 pb-2">
        <CardTitle className="flex items-center gap-2">
          <span
            className={cn(jetBrainsMono.className, "text-2xl tracking-tighter")}
          >
            {maxValueIndex.value}
          </span>
          <Badge variant="secondary">
            <TrendingUp
              className={cn("h-4 w-4", percentageChange < 0 && "rotate-180")}
            />
            <span> {percentageChange}%</span>
          </Badge>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div ref={containerRef} className="h-[250px] w-full">
          <AnimatePresence mode="wait">
            <ChartContainer config={config}>
              <BarChart
                width={containerWidth || 300}
                height={250}
                data={data}
                onMouseLeave={() => setActiveIndex(undefined)}
                margin={{
                  top: 5,
                  right: 5,
                  left: CHART_MARGIN,
                  bottom: 5,
                }}
              >
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                  tickFormatter={(value) => value.slice(0, 3)}
                />
                <Bar dataKey="desktop" radius={4}>
                  {data.map((_, index) => (
                    <Cell
                      key={index}
                      className="duration-200"
                      fill={COLORS[index % COLORS.length]}
                      opacity={index === maxValueIndex.index ? 1 : 0.6}
                      onMouseEnter={() => setActiveIndex(index)}
                    />
                  ))}
                </Bar>
                <ReferenceLine
                  opacity={0.4}
                  y={springyValue}
                  stroke="var(--secondary-foreground)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  label={<CustomReferenceLabel value={maxValueIndex.value} />}
                />
              </BarChart>
            </ChartContainer>
          </AnimatePresence>
        </div>
      </CardContent>
    </Card>
  );
}

interface CustomReferenceLabelProps {
  viewBox?: { x?: number; y?: number };
  value: number;
}

const CustomReferenceLabel: React.FC<CustomReferenceLabelProps> = ({
  viewBox,
  value,
}) => {
  const x = viewBox?.x ?? 0;
  const y = viewBox?.y ?? 0;

  const width = React.useMemo(() => {
    const characterWidth = 8;
    const padding = 10;
    return value.toString().length * characterWidth + padding;
  }, [value]);

  return (
    <>
      <rect
        x={x - CHART_MARGIN}
        y={y - 9}
        width={width}
        height={18}
        fill="var(--secondary-foreground)"
        rx={4}
      />
      <text
        fontWeight={600}
        x={x - CHART_MARGIN + 6}
        y={y + 4}
        fill="var(--primary-foreground)"
      >
        {value}
      </text>
    </>
  );
};

