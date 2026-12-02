import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

interface VoteChartProps {
  agreeVotes: number;
  disagreeVotes: number;
}

export function VoteDoughnutChart({ agreeVotes, disagreeVotes }: VoteChartProps) {
  const hasVotes = agreeVotes + disagreeVotes > 0;
  const data = {
    labels: ['SETUJU', 'TIDAK SETUJU'],
    datasets: [
      {
        data: hasVotes ? [agreeVotes, disagreeVotes] : [1, 0],
        backgroundColor: hasVotes ? ['#0F294A', '#EA580C'] : ['#E2E8F0', '#F1F5F9'],
        borderColor: '#FFFFFF',
        borderWidth: 3,
        hoverOffset: 4,
      },
    ],
  };

  return (
    <div className="h-64 w-full flex items-center justify-center" data-testid="vote-doughnut-chart">
      <Doughnut
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 180 },
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                usePointStyle: true,
                padding: 18,
                font: { family: 'DM Sans, sans-serif', size: 12, weight: 600 },
                color: '#334155',
              },
            },
            tooltip: {
              enabled: hasVotes,
            },
          },
        }}
      />
    </div>
  );
}

export function VoteBarChart({ agreeVotes, disagreeVotes }: VoteChartProps) {
  const data = {
    labels: ['Suara SETUJU', 'Suara TIDAK SETUJU'],
    datasets: [
      {
        label: 'Jumlah Suara Sah',
        data: [agreeVotes, disagreeVotes],
        backgroundColor: ['#0F294A', '#EA580C'],
        borderRadius: 8,
        barThickness: 54,
      },
    ],
  };

  return (
    <div className="h-64 w-full" data-testid="vote-bar-chart">
      <Bar
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 180 },
          plugins: {
            legend: { display: false },
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                precision: 0,
                color: '#475569',
                font: { family: 'JetBrains Mono, monospace', size: 11 },
              },
              grid: { color: '#F1F5F9' },
            },
            x: {
              ticks: {
                color: '#0F172A',
                font: { family: 'DM Sans, sans-serif', size: 12, weight: 600 },
              },
              grid: { display: false },
            },
          },
        }}
      />
    </div>
  );
}

interface ParticipationChartProps {
  totalVoted: number;
  notVoted: number;
}

export function ParticipationDoughnutChart({ totalVoted, notVoted }: ParticipationChartProps) {
  const hasAny = totalVoted + notVoted > 0;
  const data = {
    labels: ['Sudah Memilih', 'Belum Memilih'],
    datasets: [
      {
        data: hasAny ? [totalVoted, notVoted] : [0, 1],
        backgroundColor: ['#059669', '#CBD5E1'],
        borderColor: '#FFFFFF',
        borderWidth: 3,
      },
    ],
  };

  return (
    <div className="h-64 w-full flex items-center justify-center" data-testid="participation-chart">
      <Doughnut
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 180 },
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                usePointStyle: true,
                padding: 18,
                font: { family: 'DM Sans, sans-serif', size: 12, weight: 600 },
                color: '#334155',
              },
            },
          },
        }}
      />
    </div>
  );
}

export function FacultyBarChart({
  dataList,
}: {
  dataList: Array<{ faculty: string; total: number; voted: number }>;
}) {
  const data = {
    labels: dataList.map((f) => f.faculty.replace('Fakultas ', 'Fak. ')),
    datasets: [
      {
        label: 'Sudah Memilih',
        data: dataList.map((f) => f.voted),
        backgroundColor: '#0F294A',
        borderRadius: 6,
      },
      {
        label: 'Belum Memilih',
        data: dataList.map((f) => Math.max(0, f.total - f.voted)),
        backgroundColor: '#E2E8F0',
        borderRadius: 6,
      },
    ],
  };

  return (
    <div className="h-64 w-full" data-testid="faculty-bar-chart">
      <Bar
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 180 },
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                usePointStyle: true,
                font: { family: 'DM Sans, sans-serif', size: 12 },
              },
            },
          },
          scales: {
            x: {
              stacked: true,
              grid: { display: false },
              ticks: { font: { family: 'DM Sans, sans-serif', size: 11 }, color: '#334155' },
            },
            y: {
              stacked: true,
              beginAtZero: true,
              ticks: {
                precision: 0,
                font: { family: 'JetBrains Mono, monospace', size: 11 },
                color: '#475569',
              },
              grid: { color: '#F1F5F9' },
            },
          },
        }}
      />
    </div>
  );
}
