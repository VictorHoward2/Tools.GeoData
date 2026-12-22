import nodemailer, { SentMessageInfo } from "nodemailer";
import { ENV } from "../config/env";
import SMTPTransport from "nodemailer/lib/smtp-transport";
import Mail from "nodemailer/lib/mailer";
import ejs from "ejs";
import { LoggerService } from "./logger";
import {
  IAccountRequestDocument,
  IBackupReportDocument,
  IUserDocument,
} from "../db/model";
import { IAccountRequest } from "../data";
import { packageJson } from "../config";
import { readFileSync } from "fs";
import { resolvePath, serializeError } from "../utils";
import fs from "fs";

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
      LoggerService.instance.error(
        "Mail transport failed" + serializeError(err)
      );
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
      const viewFilePath = resolvePath("views", name + ".ejs");
      if (!fs.existsSync(viewFilePath)) {
        LoggerService.instance.error(
          "Template render failed: " + "No view file at path " + viewFilePath
        );
      } else {
        const template = readFileSync(viewFilePath, { encoding: "utf-8" });
        result = ejs.render(template, data);
      }
    } catch (error) {
      LoggerService.instance.error(
        "Template render failed" + serializeError(error)
      );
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
    return this.mail.sendMail(
      {
        data: request as any,
        name: "account-request-approved",
      },
      {
        to: request.email,
        subject: `(${packageJson.name}) Tài khoản của bạn đã được phê duyệt`,
      }
    );
  }

  /**
   * When admin created an account,
   * Send an email to target user.
   * @param user
   */
  async accountCreated(user: IUserDocument, origin: IAccountRequest) {
    return this.mail.sendMail(
      {
        data: {
          ...origin,
          createdAt: user.createdAt,
        },
        name: "account-created",
      },
      {
        to: origin.email,
        subject: `(${packageJson.name}) Tài khoản của bạn đã được tạo`,
      }
    );
  }

  /**
   * When application is started,
   * Notify all admins
   */
  async applicationStarted() {
    return ADMIN_MAILS.forEach((email) => {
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
   * When cluster worker stop unexpected due to error,
   * Notify all admins
   * @param error
   */
  async clusterWorkerExitError(pid: number, code: any, signal: any) {
    return ADMIN_MAILS.forEach((email) => {
      this.mail.sendMail(
        {
          data: {
            pid,
            code,
            signal,
            timestamp: new Date().toISOString(),
          },
          name: "cluster-worker-exit-error",
        },
        {
          to: email,
          subject: `(${packageJson.name}) An unexpected error occurred while application is running`,
        }
      );
    });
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
