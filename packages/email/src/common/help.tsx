import { Link, Text } from "@react-email/components"

export const Help = () => {
  return (
    <Text className="font-base text-text text-left font-normal">
      For any inquiries, please{" "}
      <Link
        className="text-primary underline"
        href="mailto:puha212@gmail.com"
      >
        contact support
      </Link>
      .
    </Text>
  )
}
