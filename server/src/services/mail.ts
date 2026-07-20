import nodemailer, { SentMessageInfo } from "nodemailer";
import { ENV } from "../config/env";
import SMTPTransport from "nodemailer/lib/smtp-transport";
import Mail from "nodemailer/lib/mailer";
import ejs from "ejs";
import path from "path";
import { LoggerService } from "./logger";
import {
  IAccountRequestDocument,
  IBackupReportDocument,
  IUserDocument,
} from "../db/model";
import { IAccountRequest } from "../data";
import { packageJson } from "../config";
import { readFileSync } from "fs";

const {
  NODE_MAILER_ALIAS,
  NODE_MAILER_PASSWORD,
  NODE_MAILER_CONFIG_HOST,
  NODE_MAILER_CONFIG_PORT,
  NODE_MAILER_SERVICE,
  NODE_MAILER_SENDER,
  ADMIN_MAILS,
} = ENV;

export const mailTransporter = nodemailer.createTransport({
  service: NODE_MAILER_SERVICE,
  host: NODE_MAILER_CONFIG_HOST,
  port: NODE_MAILER_CONFIG_PORT,
  secure: false,
  auth: {
    user: NODE_MAILER_ALIAS,
    pass: NODE_MAILER_PASSWORD,
  },
});

export class MailService {
  private static _instance: MailService | null = null;

  public static get instance() {
    return (MailService._instance ??= new MailService());
  }

  async sendMail(
    templateOptions: {
      name: string;
      data: Record<string, unknown>;
    },
    mailerOptions: Mail.Options
  ): Promise<SMTPTransport.SentMessageInfo | null> {
    let result: SentMessageInfo | null = null;
    try {
      const html = this.renderHtmlFromTemplate(templateOptions);

      result = await mailTransporter.sendMail({
        html: html,
        from: NODE_MAILER_SENDER,
        ...mailerOptions,
      });
    } catch (err) {
      LoggerService.instance.error("Mail transport failed", err);
    } finally {
      return result;
    }
  }

  renderHtmlFromTemplate(options: {
    name: string;
    data: Record<string, unknown>;
  }): string | undefined {
    const { data, name } = options;
    let result: string | undefined = undefined;
    try {
      const template = readFileSync(
        path.join(process.cwd(), "views", name + ".ejs"),
        { encoding: "utf-8" }
      );
      result = ejs.render(template, data);
    } catch (error) {
      LoggerService.instance.error("Template render failed", error);
    } finally {
      return result;
    }
  }
}

export class MailServiceHandler {
  get mail() {
    return MailService.instance;
  }

  private static _instance: MailServiceHandler | null = null;

  public static get instance() {
    return (MailServiceHandler._instance ??= new MailServiceHandler());
  }

  /**
   * When admin approved an account request,
   * Send an email to target user.
   * @param request
   */
  async accountApproved(request: IAccountRequestDocument) {
    request;
  }

  /**
   * When admin created an account,
   * Send an email to target user.
   * @param user
   */
  async accountCreated(document: IUserDocument, origin: IAccountRequest) {
    document;
    origin;
  }

  /**
   * When application is started,
   * Notify all admins
   */
  async applicationStarted() {
    ADMIN_MAILS.forEach((email) => {
      this.mail.sendMail(
        {
          data: {
            version: packageJson.version,
            time: new Date().toISOString(),
          },
          name: "app-started",
        },
        {
          to: email,
          subject: `(${packageJson.name}) Application is started`,
        }
      );
    });
  }

  /**
   * When application stop unexpected due to error,
   * Notify all admins
   * @param error
   */
  async applicationError(error: any) {
    error;
  }

  /**
   * When system start running a daily backup,
   * Notify all admins
   * @param backup
   */
  async systemBackupStart(backup: IBackupReportDocument) {
    backup;
  }

  /**
   * When system failed when running a daily backup,
   * Notify all admins
   * @param backup
   */
  async systemBackupFailed(backup: IBackupReportDocument, error: any) {
    backup;
    error;
  }
}
