type Props = {
    growthPoints: number;
    plantedItems: string[];
    compact?: boolean;
    isWilted?: boolean;
};

const renderedItems = [
    'sage',
    'olive',
    'stones',
    'terracotta',
    'lantern',
    'pond',
];

export function getGardenStage(growthPoints: number) {
    if (growthPoints >= 600) {
        return 4;
    }

    if (growthPoints >= 300) {
        return 3;
    }

    if (growthPoints >= 150) {
        return 2;
    }

    return 1;
}

export function getGardenProgress(growthPoints: number) {
    const stage = getGardenStage(growthPoints);
    const target = stage === 1 ? 150 : stage === 2 ? 300 : 600;
    const progress = Math.min(100, Math.round((growthPoints / target) * 100));

    return { stage, target, progress };
}

export default function SeimbaGardenScene({
    growthPoints,
    plantedItems,
    compact = false,
    isWilted = false,
}: Props) {
    const stage = getGardenStage(growthPoints);
    const plantScale =
        0.65 + (Math.min(Math.max(growthPoints, 0), 600) / 600) * 0.65;
    const unrenderedItems = [
        ...new Set(
            plantedItems.filter((item) => !renderedItems.includes(item)),
        ),
    ];

    return (
        <svg
            className={`seimba-garden-scene${compact ? ' is-compact' : ''}${isWilted ? ' is-wilted' : ''}`}
            viewBox="0 0 640 300"
            role="img"
            aria-label={`Taman virtual tahap ${stage}, ${plantedItems.length} item terpasang, tumbuh dari ${growthPoints} poin`}
            preserveAspectRatio="xMidYMid slice"
        >
            <defs>
                <linearGradient id="garden-sky" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#f4f0dc" />
                    <stop offset="100%" stopColor="#e9efd9" />
                </linearGradient>
                <linearGradient id="garden-ground" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor="#c8d6a6" />
                    <stop offset="100%" stopColor="#9fb47c" />
                </linearGradient>
            </defs>
            <rect width="640" height="300" fill="url(#garden-sky)" />
            <circle cx="520" cy="58" r="25" fill="#f3d994" opacity=".82" />
            <path
                d="M0 164c77-21 123-7 188 3 81 13 111-17 190-15 93 2 157 39 262 9v139H0z"
                fill="#dce8c8"
            />
            <path
                d="M32 211 320 88l291 126-289 86z"
                fill="url(#garden-ground)"
                stroke="#91a574"
                strokeWidth="3"
            />
            <path
                d="m274 179 40-17 83 36-39 18-14 55-39 17 10-66z"
                fill="#d8c6a0"
                stroke="#c6b28a"
                strokeWidth="2"
            />
            <path
                d="m280 202 20-8 9 5-20 9zm35 16 21-9 10 5-21 9zm36 17 19-9 10 5-20 9z"
                fill="#f0e2c2"
                opacity=".9"
            />
            {plantedItems.includes('stones') && (
                <g fill="#e2d9c2" stroke="#b9ad91" strokeWidth="2">
                    <ellipse cx="288" cy="231" rx="18" ry="8" />
                    <ellipse cx="328" cy="246" rx="18" ry="8" />
                    <ellipse cx="368" cy="260" rx="18" ry="8" />
                </g>
            )}
            {plantedItems.includes('pond') && (
                <g>
                    <ellipse cx="492" cy="231" rx="48" ry="21" fill="#6c9d91" />
                    <ellipse cx="492" cy="226" rx="39" ry="14" fill="#a9d0ba" />
                    <path
                        d="M472 226q12-8 24 0t24 0"
                        fill="none"
                        stroke="#e4f0d7"
                        strokeWidth="3"
                        strokeLinecap="round"
                    />
                </g>
            )}
            {plantedItems.includes('olive') && (
                <g
                    className="seimba-garden-scene__plant"
                    transform={`translate(424 194) scale(${plantScale})`}
                >
                    <path
                        d="M0 7c-2-29 1-50-8-72m7 39c18-17 22-27 24-43m-22 60c-18-15-26-21-35-38"
                        fill="none"
                        stroke="#785d3e"
                        strokeWidth="8"
                        strokeLinecap="round"
                    />
                    <g fill="#5f7945">
                        <ellipse cx="-11" cy="-69" rx="31" ry="23" />
                        <ellipse cx="19" cy="-66" rx="28" ry="23" />
                        <ellipse cx="0" cy="-91" rx="27" ry="22" />
                        <ellipse cx="-30" cy="-47" rx="24" ry="18" />
                        <ellipse cx="31" cy="-45" rx="24" ry="18" />
                    </g>
                    <g fill="#81975b">
                        <ellipse cx="-12" cy="-74" rx="16" ry="10" />
                        <ellipse cx="15" cy="-84" rx="15" ry="10" />
                        <ellipse cx="28" cy="-49" rx="14" ry="9" />
                    </g>
                    {stage >= 4 && (
                        <g fill="#9d9a51">
                            <circle cx="-24" cy="-63" r="4" />
                            <circle cx="7" cy="-54" r="4" />
                            <circle cx="25" cy="-76" r="4" />
                        </g>
                    )}
                </g>
            )}
            {plantedItems.includes('sage') && (
                <g
                    className="seimba-garden-scene__plant"
                    transform={`translate(170 226) scale(${plantScale})`}
                >
                    <path
                        d="M0 0c-2-23-1-42-10-66m12 65c4-28 15-46 28-61m-28 60c-12-24-25-37-41-48m41 48c4-20 2-35 3-49"
                        fill="none"
                        stroke="#587449"
                        strokeWidth="5"
                        strokeLinecap="round"
                    />
                    <g fill="#72925b" stroke="#5b7948" strokeWidth="1.5">
                        <ellipse
                            cx="-13"
                            cy="-55"
                            rx="17"
                            ry="8"
                            transform="rotate(42 -13 -55)"
                        />
                        <ellipse
                            cx="-31"
                            cy="-42"
                            rx="17"
                            ry="8"
                            transform="rotate(30 -31 -42)"
                        />
                        <ellipse
                            cx="8"
                            cy="-50"
                            rx="18"
                            ry="8"
                            transform="rotate(-42 8 -50)"
                        />
                        <ellipse
                            cx="26"
                            cy="-41"
                            rx="17"
                            ry="8"
                            transform="rotate(-36 26 -41)"
                        />
                        <ellipse
                            cx="-8"
                            cy="-31"
                            rx="18"
                            ry="8"
                            transform="rotate(38 -8 -31)"
                        />
                        <ellipse
                            cx="14"
                            cy="-25"
                            rx="16"
                            ry="8"
                            transform="rotate(-35 14 -25)"
                        />
                        <ellipse
                            cx="-24"
                            cy="-23"
                            rx="15"
                            ry="7"
                            transform="rotate(25 -24 -23)"
                        />
                    </g>
                    {stage >= 3 && (
                        <g fill="#ead9a2">
                            <circle cx="-10" cy="-69" r="4" />
                            <circle cx="18" cy="-66" r="4" />
                            <circle cx="2" cy="-82" r="4" />
                        </g>
                    )}
                </g>
            )}
            {plantedItems.includes('terracotta') && (
                <g
                    className="seimba-garden-scene__plant"
                    transform={`translate(500 248) scale(${plantScale * 0.75})`}
                >
                    <path
                        d="M0-15c-2-25-2-37-2-47m0 29c-14-13-20-20-23-31m24 24c12-12 18-20 20-32"
                        fill="none"
                        stroke="#60784a"
                        strokeWidth="4"
                        strokeLinecap="round"
                    />
                    <g fill="#76935c">
                        <ellipse
                            cx="-21"
                            cy="-51"
                            rx="13"
                            ry="7"
                            transform="rotate(38 -21 -51)"
                        />
                        <ellipse
                            cx="17"
                            cy="-54"
                            rx="13"
                            ry="7"
                            transform="rotate(-38 17 -54)"
                        />
                        <ellipse cx="-2" cy="-64" rx="12" ry="7" />
                    </g>
                    <path
                        d="M-25 0h50l-5 36H-20z"
                        fill="#bd7652"
                        stroke="#965a40"
                        strokeWidth="3"
                    />
                    <path
                        d="M-28 0h56v8h-56z"
                        fill="#d18a61"
                        stroke="#965a40"
                        strokeWidth="3"
                    />
                    {stage >= 4 && (
                        <circle cx="0" cy="-69" r="7" fill="#e4aa59" />
                    )}
                </g>
            )}
            {plantedItems.includes('lantern') && (
                <g transform="translate(255 224)">
                    <path d="M0 0v-31" stroke="#6b654b" strokeWidth="4" />
                    <path
                        d="M-9-33h18l-3-15H-6z"
                        fill="#f3d78d"
                        stroke="#6b654b"
                        strokeWidth="3"
                    />
                    <path d="M-6-29h12" stroke="#fff3c6" strokeWidth="3" />
                    <circle
                        cx="0"
                        cy="-39"
                        r="17"
                        fill="#f3d78d"
                        opacity=".2"
                    />
                </g>
            )}
            {unrenderedItems.map((item, index) => {
                const x = 80 + (index % 5) * 112;
                const y = 225 - Math.floor(index / 5) * 24;

                return (
                    <g key={item} transform={`translate(${x} ${y})`}>
                        <path
                            d="M0 0v-24"
                            fill="none"
                            stroke="#587449"
                            strokeWidth="4"
                            strokeLinecap="round"
                        />
                        <ellipse
                            cx="-8"
                            cy="-22"
                            rx="10"
                            ry="6"
                            transform="rotate(35 -8 -22)"
                            fill="#72925b"
                        />
                        <ellipse
                            cx="8"
                            cy="-29"
                            rx="10"
                            ry="6"
                            transform="rotate(-35 8 -29)"
                            fill="#81975b"
                        />
                        <circle cx="0" cy="-37" r="5" fill="#ead9a2" />
                    </g>
                );
            })}
            <g fill="#69834e" opacity=".8">
                <ellipse
                    cx="94"
                    cy="217"
                    rx="26"
                    ry="11"
                    transform="rotate(-20 94 217)"
                />
                <ellipse
                    cx="548"
                    cy="197"
                    rx="28"
                    ry="11"
                    transform="rotate(20 548 197)"
                />
                {stage >= 2 && (
                    <>
                        <ellipse
                            cx="120"
                            cy="234"
                            rx="25"
                            ry="10"
                            transform="rotate(15 120 234)"
                        />
                        <ellipse
                            cx="454"
                            cy="212"
                            rx="26"
                            ry="11"
                            transform="rotate(-15 454 212)"
                        />
                    </>
                )}
                {stage >= 4 && (
                    <>
                        <ellipse
                            cx="218"
                            cy="249"
                            rx="25"
                            ry="10"
                            transform="rotate(-15 218 249)"
                        />
                        <ellipse
                            cx="392"
                            cy="226"
                            rx="24"
                            ry="10"
                            transform="rotate(18 392 226)"
                        />
                    </>
                )}
            </g>
        </svg>
    );
}
