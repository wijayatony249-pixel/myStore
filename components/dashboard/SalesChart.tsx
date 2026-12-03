"use client";

import {
  Chart,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler,
  type ChartOptions,
  type ChartData,
} from "chart.js";
import { Line } from "react-chartjs-2";
import type { DailyChartPoint } from "@/lib/services/dashboard.service";

Chart.register(
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Filler
);

interface SalesChartProps {
  data: DailyChartPoint[];
  label: string;
}

function formatShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split("-");
  return `${parseInt(d, 10)} ${["", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"][parseInt(m, 10)]}`;
}

export function SalesChart({ data, label }: SalesChartProps) {
  const labels = data.map((p) => formatShortDate(p.dateStr));
  const values = data.map((p) => p.total);

  const chartData: ChartData<"line"> = {
    labels,
    datasets: [
      {
        label,
        data: values,
        fill: true,
        tension: 0.4,
        backgroundColor: "rgba(64, 128, 255, 0.10)",
        borderColor: "rgba(64, 128, 255, 0.85)",
        borderWidth: 2,
        pointBackgroundColor: "rgba(64, 128, 255, 1)",
        pointRadius: 3,
        pointHoverRadius: 5,
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const val: number =
              typeof ctx.raw === "number" ? ctx.raw : Number(ctx.raw);
            return (
              " Rp " +
              new Intl.NumberFormat("id-ID", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              }).format(val)
            );
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 11 }, maxRotation: 45, minRotation: 0 },
      },
      y: {
        beginAtZero: true,
        ticks: {
          font: { size: 11 },
          callback: (val) => {
            const n = typeof val === "number" ? val : Number(val);
            if (n >= 1_000_000)
              return (
                "Rp " +
                new Intl.NumberFormat("id-ID").format(n / 1_000_000) +
                "jt"
              );
            if (n >= 1_000)
              return (
                "Rp " +
                new Intl.NumberFormat("id-ID").format(n / 1_000) +
                "rb"
              );
            return "Rp " + new Intl.NumberFormat("id-ID").format(n);
          },
        },
      },
    },
  };

  return (
    <div style={{ height: "220px", position: "relative" }}>
      <Line data={chartData} options={options} />
    </div>
  );
}
