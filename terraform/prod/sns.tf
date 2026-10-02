# Alert topic. The email subscription is left out so no address lands in git;
# subscribe by hand or through a variable later.
resource "aws_sns_topic" "alerts" {
  name              = "SimPictures_Alerts"
  kms_master_key_id = "alias/aws/sns"
}
