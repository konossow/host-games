import React from 'react';
import {createRoot} from "react-dom/client";
import './index.css';
import {insertCoin} from "playroomkit";
import App from './components/App/App';
import {PromptProvider} from './hooks/usePrompt';
import {ConfigProvider} from "antd";

const root = createRoot(
    document.getElementById('root') as HTMLElement
);
insertCoin({
    gameId: "j9LokelhfZaqoxPjfBws",
    roomCode: 'POPO',
    skipLobby: true,
    streamMode: true,
    reconnectGracePeriod: 1000 * 60 * 5
}).then(() => (
    root.render(
        <ConfigProvider
            theme={{
                token: {
                    colorTextBase: '#75163F'
                },
                components: {
                    Slider: {
                        dotSize: 32,
                        railSize: 8,
                        handleSize: 20,
                        handleSizeHover: 22,
                        controlSize: 0
                    },
                },
            }}
        >
            <PromptProvider>
                <App/>
            </PromptProvider>
        </ConfigProvider>
    )
))
