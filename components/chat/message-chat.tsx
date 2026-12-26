import { MessageScrollerItem } from "@/components/ui/message-scroller"
import {
    Message,
    MessageContent,
    MessageFooter,
} from "@/components/ui/message"
import { Bubble, BubbleContent } from "@/components/ui/bubble"

export type MessageChatProps = {
    id: string
    content: string
    align?: "start" | "end"
    variant?:
    | "default"
    | "secondary"
    | "muted"
    | "tinted"
    | "outline"
    | "ghost"
    | "destructive"
    | "transparent"
    time?: string
    scrollAnchor?: boolean
}

const MessageChat = ({
    id,
    content,
    align = "start",
    variant = "secondary",
    time,
    scrollAnchor = false,
}: MessageChatProps) => {
    return (
        <MessageScrollerItem messageId={id} scrollAnchor={scrollAnchor}>
            <Message align={align}>
                <MessageContent>
                    <Bubble align={align} variant={variant}>
                        <BubbleContent>{content}</BubbleContent>
                    </Bubble>
                    {time && <MessageFooter>{time}</MessageFooter>}
                </MessageContent>
            </Message>
        </MessageScrollerItem>
    )
}

export default MessageChat
