interface GreetingProps {
	name?: string;
}

export function Greeting({ name = "Preact 10" }: GreetingProps) {
	return <p className="greeting">Hello {name}</p>;
}
