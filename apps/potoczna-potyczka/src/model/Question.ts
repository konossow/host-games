import type Answer from "./Answer";

export default interface Question {
    id: number;
    themes?: string[];
    description: string;
    answers: Answer[];
}
