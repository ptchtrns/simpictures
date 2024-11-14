/**
 * * Can't disabled this notification in settings
 * Required e-mail notifications:
 * - E-mail confirm*
 * - E-mail has been confirmed*
 * - Password change link*
 * - Password has been reset*
 * - Picture accepted
 * - Picture rejected
 * 
 * Future e-mails:
 * - Account login
 * - Picture got 10, 100, 500, 1000 likes
 * - 
 */

import "server-only"

import { SendMailClient } from "zeptomail";
import ejs from 'ejs';

import emailConfirmTemplate from '../emailTemplates/emailConfirm.html'
import passwordResetTemplate from '../emailTemplates/passwordReset.html'

export async function sendConfirmEmailLink(email: string, username: string, emailKey: string){
    // Define the dynamic content
    const replacements = {
      email,
      username,
      emailKey,
    }

    const htmlContent = ejs.render(emailConfirmTemplate, replacements);

    if(!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN){
      return console.log("No zeptomail token or url")
    }

    const client = new SendMailClient({url: process.env.ZEPTOMAIL_URL, token: process.env.ZEPTOMAIL_TOKEN});

    client.sendMail({
        "from": 
        {
            "address": "notifications@simpictures.com",
            "name": "notifications"
        },
        "to": 
        [
            {
            "email_address": 
                {
                    "address": email,
                    "name": username
                }
            }
        ],
        "subject": "Confirm your e-mail",
        "htmlbody": htmlContent,
    }).catch((error: Error) => console.log("E-mail send error: "+error));
}

export async function sendResetLinkEmail(email: string, username: string, resetKey: string){
    // Define the dynamic content
    const replacements = {
      email,
      username,
      resetKey,
    }

    const htmlContent = ejs.render(passwordResetTemplate, replacements);

    if(!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN){
      return console.log("No zeptomail token or url")
    }

    const client = new SendMailClient({url: process.env.ZEPTOMAIL_URL, token: process.env.ZEPTOMAIL_TOKEN});

    client.sendMail({
        "from": 
        {
            "address": "notifications@simpictures.com",
            "name": "notifications"
        },
        "to": 
        [
            {
            "email_address": 
                {
                    "address": email,
                    "name": username
                }
            }
        ],
        "subject": "Reset your password",
        "htmlbody": htmlContent,
    }).catch((error: Error) => console.log("E-mail send error: "+error));
}