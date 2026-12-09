import { useState } from "react";
import type { AlertColor } from "@mui/material/Alert";
import { useTranslate } from "../i18n/useTranslate";
import { closedFeedbackModal, feedbackTitleKeys } from "../utils/constants";

/** State + open/close handlers for the shared `InfoModal` feedback dialog. */
export const useFeedbackModal = () => {
    const translate = useTranslate();
    const [feedbackModal, setFeedbackModal] = useState(closedFeedbackModal);

    const showFeedback = (severity: AlertColor, message: string) => {
        setFeedbackModal({
            open: true,
            severity,
            title: translate(feedbackTitleKeys[severity]),
            message,
        });
    };

    const closeFeedback = () => setFeedbackModal(closedFeedbackModal);

    return { feedbackModal, showFeedback, closeFeedback };
};
