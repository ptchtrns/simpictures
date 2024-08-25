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
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import path from "path";
import fs from 'fs';
import ejs from 'ejs';


export async function sendPictureRejectionEmail(email: string, imageUrl: string, username: string, reason: string){
  try{

    const filePath = path.join(process.cwd(), 'src', 'emailTemplates', 'pictureRejected.html');
    const templateFile = fs.readFileSync(filePath, 'utf8');
    
    // Define the dynamic content
    const replacements = {
      username,
      imageUrl,
      reason,
    }

    const htmlContent = ejs.render(templateFile, replacements);

    if(!process.env.AWS_REGION || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY){
      return console.log("aws client problem i think")
    }
    
    const params = {
      Source: "notifications@simpictures.com",
      Destination: {
          ToAddresses: [
              'ptchtrns@gmail.com'
          ]
      },
      Message: {
        Subject: {
          Data: 'Your picture has been rejected',
          Charset: 'UTF-8'
        },
        Body: {
          Html: {
            Data: htmlContent,
            Charset: 'UTF-8'
          },
          Text: {
            Data: `
              Dear ${username}, Thank you so much for your submission. Unfortunately, your picture has been rejected by the moderators. The reason is: ${reason}
            `,
            Charset: 'UTF-8'
          }
        }
      }
    }

    const ses = new SESClient({ region: "eu-west-1" }); // Ireland
    const command = new SendEmailCommand(params);
    await ses.send(command);

  }catch(e) {console.log(e)}
}

export async function sendPictureAcceptanceEmail(email: string, imageUrl: string, username: string, pictureId: string){
  try{

    const filePath = path.join(process.cwd(), 'src', 'emailTemplates', 'pictureAccepted.html');
    const templateFile = fs.readFileSync(filePath, 'utf8');
    
    // Define the dynamic content
    const replacements = {
      username,
      imageUrl,
      pictureId,
    }

    const htmlContent = ejs.render(templateFile, replacements);

    if(!process.env.AWS_REGION || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY){
      return console.log("aws client problem i think")
    }
    
    const params = {
      Source: "notifications@simpictures.com",
      Destination: {
          ToAddresses: [
              'ptchtrns@gmail.com'
          ]
      },
      Message: {
        Subject: {
          Data: 'Your picture has been accepted',
          Charset: 'UTF-8'
        },
        Body: {
          Html: {
            Data: htmlContent,
            Charset: 'UTF-8'
          },
          Text: {
            Data: `
              Dear ${username}, Thank you so much for your submission! Your picture has been accepted by the moderators. You can check it out in your profile: https://app.simpictures.com/user/${username}/.
            `,
            Charset: 'UTF-8'
          }
        }
      }
    }

    const ses = new SESClient({ region: "eu-west-1" }); // Ireland
    const command = new SendEmailCommand(params);
    await ses.send(command);

  }catch(e) {console.log(e)}
}

export async function sendConfirmEmailLink(email: string, username: string, emailKey: string){
  try{

    const filePath = path.join(process.cwd(), 'src', 'emailTemplates', 'emailConfirm.html');
    const templateFile = fs.readFileSync(filePath, 'utf8');
    
    // Define the dynamic content
    const replacements = {
      email,
      username,
      emailKey,
    }

    const htmlContent = ejs.render(templateFile, replacements);

    if(!process.env.AWS_REGION || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY){
      return console.log("aws client problem i think")
    }
    
    const params = {
      Source: "notifications@simpictures.com",
      Destination: {
          ToAddresses: [
              'ptchtrns@gmail.com'
          ]
      },
      Message: {
        Subject: {
          Data: 'Confirm your e-mail',
          Charset: 'UTF-8'
        },
        Body: {
          Html: {
            Data: htmlContent,
            Charset: 'UTF-8'
          },
          Text: {
            Data: `
              Dear ${username}, Welcome onboard! If you haven't tried to sign up on SimPictures, please ignore this e-mail. Otherwise, please confirm your e-mail here: https://app.simpictures.com/auth/email-confirm?email=${email}&emailKey=${emailKey}.
            `,
            Charset: 'UTF-8'
          }
        }
      }
    }

    const ses = new SESClient({ region: "eu-west-1" }); // Ireland
    const command = new SendEmailCommand(params);
    await ses.send(command);

  }catch(e) {console.log(e)}
}

export async function sendResetLinkEmail(email: string, username: string, resetKey: string){
  try{

    const filePath = path.join(process.cwd(), 'src', 'emailTemplates', 'passwordReset.html');
    const templateFile = fs.readFileSync(filePath, 'utf8');
    
    // Define the dynamic content
    const replacements = {
      email,
      username,
      resetKey,
    }

    const htmlContent = ejs.render(templateFile, replacements);

    if(!process.env.AWS_REGION || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY){
      return console.log("aws client problem i think")
    }
    
    const params = {
      Source: "notifications@simpictures.com",
      Destination: {
          ToAddresses: [
              'ptchtrns@gmail.com'
          ]
      },
      Message: {
        Subject: {
          Data: 'Reset your password',
          Charset: 'UTF-8'
        },
        Body: {
          Html: {
            Data: htmlContent,
            Charset: 'UTF-8'
          },
          Text: {
            Data: `
              Dear ${username}, If you haven't requested a password change, please ignore this e-mail. Otherwise, you can reset your password here: https://app.simpictures.com/auth/set-new-password?resetKey=${resetKey}&email=${email}.
            `,
            Charset: 'UTF-8'
          }
        }
      }
    }

    const ses = new SESClient({ region: "eu-west-1" }); // Ireland
    const command = new SendEmailCommand(params);
    await ses.send(command);

  }catch(e) {console.log(e)}
}