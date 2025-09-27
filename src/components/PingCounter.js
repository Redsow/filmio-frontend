import React, { useEffect } from 'react';

const PingCounter = ({ latency }) => {
    useEffect(() => {
        console.log('PingCounter rendered with latency:', latency);
    }, [latency]);

    // Определение статуса на основе значения пинга
    const getPingStatus = (ping) => {
        if (ping < 50) return { color: 'text-green-500', bgColor: 'bg-green-500', label: 'Отличное' };
        if (ping < 100) return { color: 'text-yellow-500', bgColor: 'bg-yellow-500', label: 'Хорошее' };
        if (ping < 200) return { color: 'text-orange-500', bgColor: 'bg-orange-500', label: 'Среднее' };
        return { color: 'text-red-500', bgColor: 'bg-red-500', label: 'Плохое' };
    };

    const status = getPingStatus(latency);

    // Сигнальные полоски в зависимости от качества соединения
    const renderSignalBars = () => {
        const bars = [];
        const totalBars = 4;
        let activeBars = 0;

        if (latency < 50) activeBars = 4;
        else if (latency < 100) activeBars = 3;
        else if (latency < 200) activeBars = 2;
        else activeBars = 1;

        for (let i = 0; i < totalBars; i++) {
            const isActive = i < activeBars;
            const barHeight = 3 + (i * 1); // Увеличиваем высоту для каждой полоски

            bars.push(
                <div
                    key={i}
                    className={`w-1 mx-0.5 rounded-sm ${isActive ? status.bgColor : 'bg-neutral-300 dark:bg-neutral-700'}`}
                    style={{ height: `${barHeight}px` }}
                ></div>
            );
        }

        return (
            <div className="flex items-end">
                {bars}
            </div>
        );
    };

    return (
        <div className="ping-counter flex items-center bg-neutral-100 dark:bg-neutral-800 rounded-lg px-2.5 py-1.5 text-neutral-800 dark:text-white text-sm gap-2 shadow-sm w-32">
            {renderSignalBars()}
            <div className="flex flex-col">
                <span className={`font-medium ${status.color}`}>{latency} мс</span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">Пинг</span>
            </div>
        </div>
    );
};

export default PingCounter;

