import {
    createContext,
    useContext,
    useRef,
    useState,
    type PropsWithChildren,
} from 'react';

export type DemoTask = {
    id: number;
    title: string;
    category: string;
    duration: string;
    icon: 'focus' | 'walk' | 'study' | 'other';
    done: boolean;
};

export type MoodName = 'Tenang' | 'Bahagia' | 'Fokus' | 'Lelah' | 'Tegang';

export type DemoReflection = {
    id: number;
    mood: MoodName;
    energy: number;
    focus: number;
    dateLabel: string;
    timeLabel: string;
    timestamp: number;
    note: string;
};

export type PlannerCategory =
    | 'Study'
    | 'Work'
    | 'Personal'
    | 'Exercise'
    | 'Rest'
    | 'Other';

export type PlannerPriority = 'Rendah' | 'Sedang' | 'Tinggi';

export type PlannerTask = {
    id: number;
    title: string;
    category: PlannerCategory;
    priority: PlannerPriority;
    date: string;
    startTime: string;
    endTime: string;
    note: string;
    done: boolean;
};

export type GardenItemId =
    | 'sage'
    | 'olive'
    | 'stones'
    | 'terracotta'
    | 'lantern'
    | 'pond';

export type DetoxChallenge = {
    id: number;
    title: string;
    description: string;
    durationMinutes: number;
    targetSessions: number;
    completedSessions: number;
    rewardPoints: number;
    icon: 'cup' | 'book' | 'tree' | 'focus' | 'bell' | 'moon';
};

export type DetoxHistoryItem = {
    id: number;
    challengeTitle: string;
    timeLabel: string;
    points: number;
};

type NewPlannerTask = Omit<PlannerTask, 'id' | 'done'>;

function getLocalDateValue(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function createInitialPlannerTasks(): PlannerTask[] {
    const today = getLocalDateValue(new Date());

    return [
        {
            id: 1,
            title: 'Review ringkasan riset nutrisi mingguan',
            category: 'Study',
            priority: 'Tinggi',
            date: today,
            startTime: '13:00',
            endTime: '14:00',
            note: 'Baca catatan riset dan rangkum temuan utama.',
            done: false,
        },
        {
            id: 2,
            title: 'Kirim laporan progres proyek kuartal',
            category: 'Work',
            priority: 'Tinggi',
            date: today,
            startTime: '15:30',
            endTime: '16:30',
            note: 'Periksa angka dan lampiran sebelum dikirim.',
            done: false,
        },
        {
            id: 3,
            title: 'Jogging ringan 25 menit di taman',
            category: 'Exercise',
            priority: 'Sedang',
            date: today,
            startTime: '17:00',
            endTime: '17:30',
            note: 'Jaga ritme santai dan bawa air minum.',
            done: false,
        },
        {
            id: 4,
            title: 'Jeda mata & tidur siang singkat 20 menit',
            category: 'Rest',
            priority: 'Rendah',
            date: today,
            startTime: '12:40',
            endTime: '13:00',
            note: 'Istirahat sebentar sebelum melanjutkan kegiatan.',
            done: true,
        },
        {
            id: 5,
            title: 'Belanja bahan makan malam sehat',
            category: 'Personal',
            priority: 'Sedang',
            date: today,
            startTime: '18:30',
            endTime: '19:00',
            note: 'Siapkan daftar belanja sebelum berangkat.',
            done: false,
        },
        {
            id: 6,
            title: 'Rapikan meja kerja sebelum istirahat',
            category: 'Other',
            priority: 'Rendah',
            date: today,
            startTime: '20:30',
            endTime: '21:00',
            note: 'Sisihkan lima menit untuk merapikan ruang kerja.',
            done: true,
        },
    ];
}

const initialDetoxChallenges: DetoxChallenge[] = [
    {
        id: 1,
        title: 'Take a Short Break',
        description:
            'Jauhkan pandangan dari layar sejenak, regangkan bahu, dan minum air agar mata serta pikiran kembali segar.',
        durationMinutes: 10,
        targetSessions: 3,
        completedSessions: 2,
        rewardPoints: 20,
        icon: 'cup',
    },
    {
        id: 2,
        title: 'Read for 15 Minutes',
        description:
            'Nikmati bacaan favorit tanpa berpindah aplikasi selama beberapa menit.',
        durationMinutes: 15,
        targetSessions: 1,
        completedSessions: 1,
        rewardPoints: 30,
        icon: 'book',
    },
    {
        id: 3,
        title: 'Outdoor Activity',
        description:
            'Luangkan waktu di luar ruangan dan biarkan tubuh bergerak tanpa terganggu notifikasi.',
        durationMinutes: 30,
        targetSessions: 1,
        completedSessions: 0,
        rewardPoints: 50,
        icon: 'tree',
    },
    {
        id: 4,
        title: 'Focus Session',
        description:
            'Pilih satu aktivitas penting dan kerjakan dalam satu sesi fokus tanpa membuka media sosial.',
        durationMinutes: 25,
        targetSessions: 2,
        completedSessions: 1,
        rewardPoints: 40,
        icon: 'focus',
    },
    {
        id: 5,
        title: 'Notification-Free Time',
        description:
            'Matikan notifikasi sementara agar kamu bisa hadir penuh pada kegiatan yang sedang dilakukan.',
        durationMinutes: 45,
        targetSessions: 1,
        completedSessions: 0,
        rewardPoints: 45,
        icon: 'bell',
    },
    {
        id: 6,
        title: 'No-Screen Before Bed',
        description:
            'Jauhkan perangkat sebelum tidur untuk memberi waktu bagi tubuh beristirahat dengan tenang.',
        durationMinutes: 60,
        targetSessions: 1,
        completedSessions: 1,
        rewardPoints: 60,
        icon: 'moon',
    },
];

const initialDetoxHistory: DetoxHistoryItem[] = [
    {
        id: 1,
        challengeTitle: 'Read for 15 Minutes',
        timeLabel: 'Hari ini, 09.15 WIB',
        points: 30,
    },
    {
        id: 2,
        challengeTitle: 'No-Screen Before Bed',
        timeLabel: 'Kemarin, 21.30 WIB',
        points: 60,
    },
    {
        id: 3,
        challengeTitle: 'Take a Short Break',
        timeLabel: 'Kemarin, 15.10 WIB',
        points: 20,
    },
];

const initialTasks: DemoTask[] = [
    {
        id: 1,
        title: 'Kerjakan 1 tugas prioritas tinggi',
        category: 'Deep Work',
        duration: '35 mnt',
        icon: 'focus',
        done: false,
    },
    {
        id: 2,
        title: 'Jalan santai setelah sesi fokus',
        category: 'Exercise',
        duration: '15 mnt',
        icon: 'walk',
        done: false,
    },
    {
        id: 3,
        title: 'Review materi tanpa distraksi',
        category: 'Study',
        duration: '25 mnt',
        icon: 'study',
        done: false,
    },
];

const initialReflections: DemoReflection[] = [
    {
        id: 5,
        mood: 'Tenang',
        energy: 4,
        focus: 4,
        dateLabel: '09 Des 2026',
        timeLabel: '08.30 WIB • Refleksi Pagi',
        timestamp: Date.parse('2026-12-09T08:30:00+07:00'),
        note: 'Pagi terasa lebih ringan setelah jalan santai 15 menit di halaman tanpa membuka ponsel terlebih dahulu.',
    },
    {
        id: 4,
        mood: 'Fokus',
        energy: 4,
        focus: 5,
        dateLabel: '08 Des 2026',
        timeLabel: '13.15 WIB • Refleksi Siang',
        timestamp: Date.parse('2026-12-08T13:15:00+07:00'),
        note: 'Berhasil menyelesaikan dua blok kerja mendalam tanpa terganggu notifikasi grup chat selama sesi detox.',
    },
    {
        id: 3,
        mood: 'Bahagia',
        energy: 5,
        focus: 4,
        dateLabel: '07 Des 2026',
        timeLabel: '20.00 WIB • Refleksi Malam',
        timestamp: Date.parse('2026-12-07T20:00:00+07:00'),
        note: 'Tidur cukup 7,5 jam dan makan malam bersama keluarga membuat energi terasa penuh untuk minggu baru.',
    },
    {
        id: 2,
        mood: 'Lelah',
        energy: 2,
        focus: 3,
        dateLabel: '06 Des 2026',
        timeLabel: '20.45 WIB • Refleksi Malam',
        timestamp: Date.parse('2026-12-06T20:45:00+07:00'),
        note: 'Banyak rapat beruntun sejak siang. Memilih menutup laptop lebih awal dan menyalakan mode tanpa layar sebelum tidur.',
    },
    {
        id: 1,
        mood: 'Tenang',
        energy: 4,
        focus: 4,
        dateLabel: '05 Des 2026',
        timeLabel: '08.15 WIB • Refleksi Pagi',
        timestamp: Date.parse('2026-12-05T08:15:00+07:00'),
        note: 'Menulis tiga hal yang disyukuri sebelum memulai pekerjaan membuat pikiran lebih tertata.',
    },
];

type DemoTaskContextValue = {
    tasks: DemoTask[];
    completedTasks: number;
    allTasksDone: boolean;
    addTask: (title: string) => void;
    toggleTask: (id: number) => void;
    reflections: DemoReflection[];
    addReflection: (
        reflection: Omit<
            DemoReflection,
            'id' | 'dateLabel' | 'timeLabel' | 'timestamp'
        >,
    ) => number;
    todayCheckIn: DemoReflection | null;
    selectedReflectionId: number | null;
    setSelectedReflectionId: (id: number | null) => void;
    plannerTasks: PlannerTask[];
    addPlannerTask: (task: NewPlannerTask) => PlannerTask;
    updatePlannerTask: (id: number, task: NewPlannerTask) => void;
    deletePlannerTask: (id: number) => void;
    togglePlannerTask: (id: number) => void;
    gardenPoints: number;
    gardenGrowthPoints: number;
    plantedGardenItems: GardenItemId[];
    awardGardenPoints: (points: number) => void;
    careForGarden: () => boolean;
    unlockGardenItem: (id: GardenItemId, cost: number) => boolean;
    detoxChallenges: DetoxChallenge[];
    detoxHistory: DetoxHistoryItem[];
    detoxDailyStepsTarget: number;
    detoxScreenTimeLimit: number;
    updateDetoxChallengeTarget: (
        id: number,
        durationMinutes: number,
        targetSessions: number,
    ) => void;
    completeDetoxChallenge: (id: number) => {
        completed: boolean;
        rewarded: boolean;
    };
};

const DemoTaskContext = createContext<DemoTaskContextValue | null>(null);

export function SeimbaDemoProvider({ children }: PropsWithChildren) {
    const [tasks, setTasks] = useState(initialTasks);
    const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>(
        createInitialPlannerTasks,
    );
    const [reflections, setReflections] = useState(initialReflections);
    const [todayCheckIn, setTodayCheckIn] = useState<DemoReflection | null>(
        null,
    );
    const [selectedReflectionId, setSelectedReflectionId] = useState<
        number | null
    >(initialReflections[0].id);
    const [gardenState, setGardenState] = useState({
        points: 420,
        growthPoints: 420,
        plantedItems: [
            'sage',
            'olive',
            'stones',
            'terracotta',
        ] as GardenItemId[],
    });
    const [detoxChallenges, setDetoxChallenges] = useState(
        initialDetoxChallenges,
    );
    const [detoxHistory, setDetoxHistory] = useState(initialDetoxHistory);
    const rewardedActivities = useRef(new Set<string>());
    const rewardedDetoxChallenges = useRef(new Set([2, 6]));
    const completedTasks = tasks.filter((task) => task.done).length;
    const allTasksDone = tasks.length > 0 && completedTasks === tasks.length;

    const awardGardenPoints = (points: number) => {
        setGardenState((current) => ({
            ...current,
            points: current.points + points,
            growthPoints: current.growthPoints + points,
        }));
    };

    const rewardActivity = (key: string, points: number) => {
        if (rewardedActivities.current.has(key)) {
            return;
        }

        rewardedActivities.current.add(key);
        awardGardenPoints(points);
    };

    const rewardCompletedDetoxChallenge = (challenge: DetoxChallenge) => {
        if (rewardedDetoxChallenges.current.has(challenge.id)) {
            return false;
        }

        rewardedDetoxChallenges.current.add(challenge.id);
        const now = new Date();
        const time = new Intl.DateTimeFormat('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        }).format(now);

        setDetoxHistory((current) => [
            {
                id: now.getTime(),
                challengeTitle: challenge.title,
                timeLabel: `Hari ini, ${time} WIB`,
                points: challenge.rewardPoints,
            },
            ...current,
        ]);
        awardGardenPoints(challenge.rewardPoints);

        return true;
    };

    const addTask = (title: string) => {
        setTasks((current) => [
            ...current,
            {
                id: Date.now(),
                title,
                category: 'Pribadi',
                duration: 'Baru',
                icon: 'other',
                done: false,
            },
        ]);
    };

    const toggleTask = (id: number) => {
        const task = tasks.find((item) => item.id === id);

        if (task && !task.done) {
            rewardActivity(`recommendation-${id}`, 25);
        }

        setTasks((current) =>
            current.map((task) =>
                task.id === id ? { ...task, done: !task.done } : task,
            ),
        );
    };

    const addPlannerTask = (task: NewPlannerTask) => {
        const newTask = { ...task, id: Date.now(), done: false };

        setPlannerTasks((current) => [newTask, ...current]);

        return newTask;
    };

    const updatePlannerTask = (id: number, task: NewPlannerTask) => {
        setPlannerTasks((current) =>
            current.map((item) =>
                item.id === id ? { ...item, ...task } : item,
            ),
        );
    };

    const deletePlannerTask = (id: number) => {
        setPlannerTasks((current) => current.filter((task) => task.id !== id));
    };

    const togglePlannerTask = (id: number) => {
        const task = plannerTasks.find((item) => item.id === id);

        if (task && !task.done) {
            rewardActivity(`planner-${id}`, 25);
        }

        setPlannerTasks((current) =>
            current.map((task) =>
                task.id === id ? { ...task, done: !task.done } : task,
            ),
        );
    };

    const careForGarden = () => {
        if (gardenState.points < 30) {
            return false;
        }

        setGardenState((current) =>
            current.points < 30
                ? current
                : {
                      ...current,
                      points: current.points - 30,
                      growthPoints: current.growthPoints + 30,
                  },
        );

        return true;
    };

    const unlockGardenItem = (id: GardenItemId, cost: number) => {
        if (
            gardenState.points < cost ||
            gardenState.plantedItems.includes(id)
        ) {
            return false;
        }

        setGardenState((current) =>
            current.points < cost || current.plantedItems.includes(id)
                ? current
                : {
                      ...current,
                      points: current.points - cost,
                      plantedItems: [...current.plantedItems, id],
                  },
        );

        return true;
    };

    const updateDetoxChallengeTarget = (
        id: number,
        durationMinutes: number,
        targetSessions: number,
    ) => {
        const challenge = detoxChallenges.find((item) => item.id === id);
        const newlyCompleted =
            challenge !== undefined &&
            challenge.completedSessions < challenge.targetSessions &&
            challenge.completedSessions >= targetSessions;

        setDetoxChallenges((current) =>
            current.map((challenge) =>
                challenge.id === id
                    ? {
                          ...challenge,
                          durationMinutes,
                          targetSessions,
                      }
                    : challenge,
            ),
        );

        if (challenge && newlyCompleted) {
            rewardCompletedDetoxChallenge(challenge);
        }
    };

    const completeDetoxChallenge = (id: number) => {
        const challenge = detoxChallenges.find((item) => item.id === id);

        if (
            !challenge ||
            challenge.completedSessions >= challenge.targetSessions
        ) {
            return { completed: false, rewarded: false };
        }

        const completedSessions = challenge.completedSessions + 1;
        const completed =
            challenge.completedSessions < challenge.targetSessions &&
            completedSessions >= challenge.targetSessions;

        setDetoxChallenges((current) =>
            current.map((item) =>
                item.id === id ? { ...item, completedSessions } : item,
            ),
        );

        const rewarded = completed
            ? rewardCompletedDetoxChallenge(challenge)
            : false;

        return { completed, rewarded };
    };

    const addReflection = (
        reflection: Omit<
            DemoReflection,
            'id' | 'dateLabel' | 'timeLabel' | 'timestamp'
        >,
    ) => {
        const now = new Date();
        const id = now.getTime();
        const dateLabel = new Intl.DateTimeFormat('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        }).format(now);
        const time = new Intl.DateTimeFormat('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        }).format(now);
        const period =
            now.getHours() < 12
                ? 'Pagi'
                : now.getHours() < 18
                  ? 'Siang'
                  : 'Malam';
        const newReflection = {
            ...reflection,
            id,
            dateLabel,
            timeLabel: `${time} WIB • Refleksi ${period}`,
            timestamp: id,
        };

        setReflections((current) => [newReflection, ...current]);
        setTodayCheckIn(newReflection);
        setSelectedReflectionId(id);
        awardGardenPoints(10);

        return id;
    };

    return (
        <DemoTaskContext.Provider
            value={{
                tasks,
                completedTasks,
                allTasksDone,
                addTask,
                toggleTask,
                reflections,
                addReflection,
                todayCheckIn,
                selectedReflectionId,
                setSelectedReflectionId,
                plannerTasks,
                addPlannerTask,
                updatePlannerTask,
                deletePlannerTask,
                togglePlannerTask,
                gardenPoints: gardenState.points,
                gardenGrowthPoints: gardenState.growthPoints,
                plantedGardenItems: gardenState.plantedItems,
                awardGardenPoints,
                careForGarden,
                unlockGardenItem,
                detoxChallenges,
                detoxHistory,
                detoxDailyStepsTarget: 8000,
                detoxScreenTimeLimit: 360,
                updateDetoxChallengeTarget,
                completeDetoxChallenge,
            }}
        >
            {children}
        </DemoTaskContext.Provider>
    );
}

export function useSeimbaDemoTasks() {
    const context = useContext(DemoTaskContext);

    if (!context) {
        throw new Error(
            'useSeimbaDemoTasks must be used within SeimbaDemoProvider.',
        );
    }

    return context;
}
