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

import "server-only";

import { SendMailClient } from "zeptomail";
import ejs from "ejs";

import emailConfirmTemplate from "../emailTemplates/emailConfirm.html";
import passwordResetTemplate from "../emailTemplates/passwordReset.html";
import pictureAcceptedTemplate from "../emailTemplates/pictureAccepted.html";
import pictureRejectedTemplate from "../emailTemplates/pictureRejected.html";
import pictureHighlightedTemplate from "../emailTemplates/pictureHighlighted.html";
import commentTemplate from "../emailTemplates/comment.html";
import replyTemplate from "../emailTemplates/reply.html";
import pictureLikesTemplate from "../emailTemplates/pictureLikes.html";
import commentLikeTemplate from "../emailTemplates/commentLike.html";

export async function sendConfirmEmailLink(
  email: string,
  username: string,
  emailKey: string,
) {
  // Define the dynamic content
  const replacements = {
    email,
    username,
    emailKey,
  };

  const htmlContent = ejs.render(emailConfirmTemplate, replacements);

  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: email,
            name: username,
          },
        },
      ],
      subject: "Confirm your e-mail",
      htmlbody: htmlContent,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}

export async function sendResetLinkEmail(
  email: string,
  username: string,
  resetKey: string,
) {
  // Define the dynamic content
  const replacements = {
    email,
    username,
    resetKey,
  };

  const htmlContent = ejs.render(passwordResetTemplate, replacements);

  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: email,
            name: username,
          },
        },
      ],
      subject: "Reset your password",
      htmlbody: htmlContent,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}

export async function sendSubmissionAcceptEmail(
  email: string,
  username: string,
  imageSrc: string,
) {
  // Define the dynamic content
  const replacements = {
    username,
    imageSrc,
  };

  const htmlContent = ejs.render(pictureAcceptedTemplate, replacements);

  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: email,
            name: username,
          },
        },
      ],
      subject: "Your picture got accepted!",
      htmlbody: htmlContent,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}

export async function sendSubmissionRejectionEmail(
  email: string,
  username: string,
  imageSrc: string,
) {
  // Define the dynamic content
  const replacements = {
    username,
    imageSrc,
  };

  const htmlContent = ejs.render(pictureRejectedTemplate, replacements);

  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: email,
            name: username,
          },
        },
      ],
      subject: "Your picture got rejected",
      htmlbody: htmlContent,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}

export async function sendPictureHighlightedEmail(
  email: string,
  username: string,
  imageSrc: string,
) {
  // Define the dynamic content
  const replacements = {
    username,
    imageSrc,
  };

  const htmlContent = ejs.render(pictureHighlightedTemplate, replacements);

  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: email,
            name: username,
          },
        },
      ],
      subject: "Your picture got highlighted",
      htmlbody: htmlContent,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}

export async function sendCommentEmail(
  email: string,
  username: string,
  imageSrc: string,
  pfpSrc: string,
  commentContent: string,
  commentAuthor: string,
  pictureUrl: string,
) {
  // Define the dynamic content
  const replacements = {
    username,
    imageSrc,
    pfpSrc,
    commentContent,
    commentAuthor,
    pictureUrl,
  };

  const htmlContent = ejs.render(commentTemplate, replacements);

  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: email,
            name: username,
          },
        },
      ],
      subject: "You received a comment!",
      htmlbody: htmlContent,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}

export async function sendReplyEmail(
  email: string,
  username: string,
  imageSrc: string,
  pfpSrc: string,
  commentContent: string,
  commentAuthor: string,
  pictureUrl: string,
) {
  // Define the dynamic content
  const replacements = {
    username,
    imageSrc,
    pfpSrc,
    commentContent,
    commentAuthor,
    pictureUrl,
  };

  const htmlContent = ejs.render(replyTemplate, replacements);

  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: email,
            name: username,
          },
        },
      ],
      subject: "Someone replied to your comment!",
      htmlbody: htmlContent,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}

export async function sendPictureLikeEmail(
  email: string,
  username: string,
  imageSrc: string,
  pictureUrl: string,
  likesNumber: 5 | 15,
) {
  // Define the dynamic content
  const replacements = {
    username,
    imageSrc,
    pictureUrl,
    likesNumber,
  };

  const htmlContent = ejs.render(pictureLikesTemplate, replacements);

  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: email,
            name: username,
          },
        },
      ],
      subject: `You've got ${likesNumber} likes on your picture!`,
      htmlbody: htmlContent,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}

export async function sendCommentLikeEmail(
  email: string,
  username: string,
  imageSrc: string,
  pfpSrc: string,
  commentContent: string,
  commentAuthor: string,
  pictureUrl: string,
) {
  // Define the dynamic content
  const replacements = {
    username,
    imageSrc,
    pfpSrc,
    commentContent,
    commentAuthor,
    pictureUrl,
  };

  const htmlContent = ejs.render(commentLikeTemplate, replacements);

  if (!process.env.ZEPTOMAIL_URL || !process.env.ZEPTOMAIL_TOKEN) {
    return console.log("No zeptomail token or url");
  }

  const client = new SendMailClient({
    url: process.env.ZEPTOMAIL_URL,
    token: process.env.ZEPTOMAIL_TOKEN,
  });

  client
    .sendMail({
      from: {
        address: "notifications@simpictures.com",
        name: "SimPictures",
      },
      to: [
        {
          email_address: {
            address: email,
            name: username,
          },
        },
      ],
      subject: `Someone liked your comment!`,
      htmlbody: htmlContent,
    })
    .catch((error: Error) => console.log("E-mail send error: " + error));
}
