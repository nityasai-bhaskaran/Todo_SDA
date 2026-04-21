import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

async function sendTemplateMessage() {
    try {
        const response = await axios({
            url: "https://graph.facebook.com/v22.0/1038803455979188/messages",
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
                "Content-Type": "application/json"
            },
            data: {
                messaging_product: "whatsapp",
                to: "916382892854",
                type: "template",
                template: {
                    name: "hello_world",
                    language: {
                        code: "en_US"
                    }
                }
            }
        });

        console.log(response.data);

    } catch (error) {
        console.error(error.response.data);
    }
}

sendTemplateMessage();